import type { Document } from "@langchain/core/documents";
import { StringOutputParser } from "@langchain/core/output_parsers";
import type { BaseRetriever } from "@langchain/core/retrievers";
import { RunnableSequence } from "@langchain/core/runnables";
import { model, prompt } from "./config-ai";
import { LanceDBRetriever } from "./retriever";
import { CacheService } from "./database/cache.service";
import { logWithTime } from "./logger";

export interface TokenUsageInfo {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  model: string;
}

/**
 * Función que formatea los documentos recuperados para el prompt.
 */
const formatDocuments = (docs: Document[]) => {
  return docs
    .map((doc, i) => {
      const source = doc.metadata.source
        ? ` (Fuente: ${doc.metadata.source})`
        : "";
      const page = doc.metadata.page ? ` [Pág: ${doc.metadata.page}]` : "";
      return `${i + 1}. ${doc.pageContent}${source}${page}`;
    })
    .join("\n\n");
};

import { ConsoleCallbackHandler } from "@langchain/core/tracers/console";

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
        return formatDocuments(docs);
      },
      question: (input: { question: string }) => input.question,
      history: (input: { history: string }) =>
        input.history || "No hay historial previo.",
      summary: (input: { summary: string }) =>
        input.summary || "No hay resumen previo.",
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
function extractTokenUsage(response: any, modelName: string): TokenUsageInfo {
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
  const ragChain = await getRAGEngine(customRetriever);

  // Invoke the chain - note: we need to invoke the chain step by step
  // to capture the model response with metadata
  const retriever = customRetriever || new LanceDBRetriever({ k: 5 });
  const docs = await retriever.invoke(question);
  const context = formatDocuments(docs);

  // Format the prompt
  const formattedPrompt = await prompt.format({
    context,
    question,
    history: history || "No hay historial previo.",
    summary: summary || "No hay resumen previo.",
  });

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
