import type { Document } from "@langchain/core/documents";
import { StringOutputParser } from "@langchain/core/output_parsers";
import type { BaseRetriever } from "@langchain/core/retrievers";
import { RunnableSequence } from "@langchain/core/runnables";
import { model, prompt } from "./config-ai";
import { LanceDBRetriever } from "./retriever";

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
