import type { Document } from "@langchain/core/documents";
import { StringOutputParser } from "@langchain/core/output_parsers";
import { PromptTemplate } from "@langchain/core/prompts"; // Importar PromptTemplate
import type { BaseRetriever } from "@langchain/core/retrievers";
import { RunnableSequence } from "@langchain/core/runnables";
import { ConsoleCallbackHandler } from "@langchain/core/tracers/console"; // Importar ConsoleCallbackHandler

import { model, prompt, summarizationModel } from "./config-ai";
import { CacheService } from "./database/cache.service";
import { logWithTime } from "./logger";
import { LanceDBRetriever } from "./retriever";

export interface TokenUsageInfo {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  model: string;
}

// Interfaz para la respuesta del modelo de LangChain para tipado más estricto
interface LangChainModelResponse {
  content: string | (any)[];
  response_metadata?: any;
}

/**
 * Función que formatea los documentos recuperados para el prompt.
 * CRÍTICO: Incluye el ID del producto para que el modelo pueda generar links correctos
 */
const formatDocuments = (docs: Document[]) => {
  return docs
    .map((doc, i) => {
      const id = doc.metadata.id ? `[ID: ${doc.metadata.id}] ` : "";
      const source = doc.metadata.source
        ? ` (Fuente: ${doc.metadata.source})`
        : "";
      const page = doc.metadata.page ? ` [Pág: ${doc.metadata.page}]` : "";
      return `${i + 1}. ${id}${doc.pageContent}${source}${page}`;
    })
    .join("\n\n");
};

// Prompt para resumir el contexto RAG
const contextSummarizationPromptTemplate = `
EXTRAE info clave. NUNCA cortes [ID: xxx] a mitad. Mantén IDs COMPLETOS.

Si pregunta sobre: fotos, imágenes, galería, productos relacionados, similar, parecido
→ Lista TODOS los [ID: xxx] completos para generar links

Si pregunta sobre: especificaciones, precio, materiales, características
→ Resumen + incluye COMPLETO el [ID: xxx] del producto

REGLA: Si un [ID: xxx] está incompleto, NO lo incluyas. Mejor omitir que truncar.

PREGUNTA: {question}

DOCUMENTOS DE CONTEXTO:
{context}

RESUMEN (MANTÉN [ID: xxx] COMPLETOS, no los cortes):
`;
const contextSummarizationPrompt = PromptTemplate.fromTemplate(
  contextSummarizationPromptTemplate,
);

/**
 * Motor RAG basado en LCEL.
 * Permite inyectar cualquier Retriever e incluye memoria híbrida.
 */
export async function getRAGEngine(
  customRetriever: BaseRetriever = new LanceDBRetriever({ k: 5 }),
  verbose = false,
) {
  const retriever = customRetriever;

  const ragChain = RunnableSequence.from([
    {
      context: async (input: {
        question: string;
        history: string;
        summary: string;
      }) => {
        const docs = await retriever.invoke(input.question);
        const rawContext = formatDocuments(docs);

        let summarizedContext = rawContext; // Default a raw si no hay resumen o falla

        if (rawContext.length > 0) {
          const summaryChain = RunnableSequence.from([
            {
              question: (i: { question: string; context: string }) =>
                i.question,
              context: (i: { question: string; context: string }) => i.context,
            },
            contextSummarizationPrompt,
            summarizationModel, // Usar el modelo más pequeño
            new StringOutputParser(),
          ]);

          const summaryResponse = await summaryChain.invoke({
            question: input.question,
            context: rawContext,
          });
          summarizedContext = summaryResponse;
        }
        return summarizedContext;
      },
      question: (input: {
        question: string;
        history: string;
        summary: string;
      }) => input.question,
      history: (input: {
        question: string;
        history: string;
        summary: string;
      }) => input.history || "No hay historial previo.",
      summary: (input: {
        question: string;
        history: string;
        summary: string;
      }) => input.summary || "No hay resumen previo.",
    },
    prompt,
    model,
    new StringOutputParser(),
  ]);

  // Si verbose es true, añadimos el handler de consola
  if (verbose) {
    return ragChain.withConfig({
      callbacks: [new ConsoleCallbackHandler()],
    });
  }

  return ragChain;
}

/**
 * Función que genera un resumen de la charla actual.
 */
export async function generateSummary(history: string, currentSummary: string) {
  const summaryPrompt = `
  Eres un experto en resumir conversaciones.
  Tu tarea es actualizar el RESUMEN ACTUAL basado en el NUEVO HISTORIAL proporcionado.
  Mantén el resumen conciso (máximo 3 párrafos) y destaca nombres, fechas y temas clave.

  RESUMEN ACTUAL:
  ${currentSummary || "No hay resumen previo."} 

  NUEVO HISTORIAL:
  ${history}

  NUEVO RESUMEN ACTUALIZADO:
  `;

  const response = await model.invoke(summaryPrompt);
  return response.content.toString();
}

/**
 * Helper function to extract token usage from LangChain response metadata
 */
function extractTokenUsage(
  response: LangChainModelResponse, // Usar la interfaz definida
  modelName: string,
): TokenUsageInfo {
  // Try to extract from response_metadata (Groq/OpenAI format)
  const metadata = response?.response_metadata;
  const usage = metadata?.usage || metadata?.token_usage;

  if (usage) {
    return {
      inputTokens: usage.prompt_tokens || usage.input_tokens || 0,
      outputTokens: usage.completion_tokens || usage.output_tokens || 0,
      totalTokens: usage.total_tokens || 0,
      model: modelName,
    };
  }

  // Fallback: no token info available
  console.warn("⚠️ No se pudo extraer información de tokens del response");
  return {
    inputTokens: 0,
    outputTokens: 0,
    totalTokens: 0,
    model: modelName,
  };
}

/**
 * Invoca el RAG engine y retorna tanto la respuesta como la información de tokens
 * Primero verifica el caché de respuestas frecuentes para ahorrar tokens
 */
export async function invokeRAGWithTokens(
  question: string,
  history: string,
  summary: string,
  customRetriever?: BaseRetriever,
): Promise<{ response: string; tokenUsage: TokenUsageInfo; cached?: boolean }> {
  // 1. Primero verificar si hay una respuesta cacheada
  const cachedResponse = CacheService.findCachedResponse(question, 0.85);

  if (cachedResponse) {
    logWithTime(`✨ Cache hit! Question: "${question}"`, "CACHE");
    CacheService.recordCacheHit(cachedResponse.id);

    return {
      response: cachedResponse.answer,
      tokenUsage: {
        inputTokens: 0,
        outputTokens: 0,
        totalTokens: 0,
        model: "cached",
      },
      cached: true,
    };
  }

  // 2. Si no hay caché, ejecutar RAG normal
  // const ragChain = await getRAGEngine(customRetriever); // Eliminada: variable no utilizada

  // Invoke the chain - note: we need to invoke the chain step by step
  // to capture the model response with metadata
  const retriever = customRetriever || new LanceDBRetriever({ k: 5 });
  const docs = await retriever.invoke(question);
  const rawContext = formatDocuments(docs); // Renombrado a rawContext

  // Debug: Log documentos recuperados
  console.log("\n🔍 ===== DOCUMENTOS RECUPERADOS =====");
  docs.forEach((doc, i) => {
    console.log(`\n[Doc ${i + 1}]`);
    console.log(`Contenido: ${doc.pageContent.substring(0, 150)}...`);
    console.log(`Metadata: ${JSON.stringify(doc.metadata)}`);
  });
  console.log("⏩ ====================================\n");

  let summarizedContext = rawContext; // Por defecto, usar el contexto crudo

  // Debug: Log contexto raw
  console.log("📝 ===== CONTEXTO RAW (SIN RESUMIR) =====");
  console.log(rawContext);
  console.log("⏩ ======================================\n");

  if (rawContext.length > 0) {
    const summaryChain = RunnableSequence.from([
      {
        question: (input: { question: string; context: string }) =>
          input.question,
        context: (input: { question: string; context: string }) =>
          input.context,
      },
      contextSummarizationPrompt,
      summarizationModel, // Usar el modelo más pequeño para resumir el contexto
      new StringOutputParser(),
    ]);

    try {
      const summaryResponse = await summaryChain.invoke({
        question,
        context: rawContext,
      });
      summarizedContext = summaryResponse;

      // Debug: Log contexto resumido
      console.log("📝 ===== CONTEXTO RESUMIDO =====");
      console.log(summarizedContext);
      console.log("⏩ ==============================\n");
    } catch (error) {
      console.error("❌ Error al resumir el contexto RAG:", error);
      // En caso de error, se usa el contexto crudo
      summarizedContext = rawContext;
    }
  }

  // Format the prompt
  const formattedPrompt = await prompt.format({
    context: summarizedContext, // Usar el contexto resumido aquí
    question,
    history: history || "No hay historial previo.",
    summary: summary || "No hay resumen previo.",
  });

  // Debug log: Ver el contexto que se pasó
  console.log("\n📋 ===== CONTEXTO PASADO AL MODELO =====");
  console.log(`Pregunta: "${question}"`);
  console.log(`Contexto (resumido): "${summarizedContext}"`);
  console.log("⏩ =====================================\n");

  // Invoke model directly to get metadata
  const modelResponse = await model.invoke(formattedPrompt);

  // Extract token usage
  const tokenUsage = extractTokenUsage(
    modelResponse,
    "llama-3.3-70b-versatile",
  );

  return {
    response: modelResponse.content.toString(),
    tokenUsage,
    cached: false,
  };
}

/**
 * Genera un resumen y retorna información de tokens
 */
export async function generateSummaryWithTokens(
  history: string,
  currentSummary: string,
): Promise<{ summary: string; tokenUsage: TokenUsageInfo }> {
  const summaryPrompt = `
  Eres un experto en resumir conversaciones.
  Tu tarea es actualizar el RESUMEN ACTUAL basado en el NUEVO HISTORIAL proporcionado.
  Mantén el resumen conciso (máximo 3 párrafos) y destaca nombres, fechas y temas clave.

  RESUMEN ACTUAL:
  ${currentSummary || "No hay resumen previo."} 

  NUEVO HISTORIAL:
  ${history}

  NUEVO RESUMEN ACTUALIZADO:
  `;

  const response = await model.invoke(summaryPrompt);
  const tokenUsage = extractTokenUsage(response, "llama-3.3-70b-versatile");

  return {
    summary: response.content.toString(),
    tokenUsage,
  };
}