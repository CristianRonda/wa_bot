import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { Document } from "@langchain/core/documents";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { logWithTime } from "./logger";

export async function processText(rawText: string) {
  // Chunking balanceado: 800 chars mantiene contexto completo sin perder precisión
  // 150 overlap para continuidad entre chunks
  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 800,
    chunkOverlap: 150,
  });

  const docs = await splitter.splitDocuments([
    new Document({ pageContent: rawText }),
  ]);

  logWithTime(`Generados ${docs.length} fragmentos de texto.`, "INGEST");
  return docs;
}

export async function processPDF(path: string) {
  const loader = new PDFLoader(path);
  const rawDocs = await loader.load();

  // Chunking balanceado: 800 chars mantiene contexto completo sin perder precisión
  // 150 overlap para continuidad entre chunks
  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 800,
    chunkOverlap: 150,
  });

  const docs = await splitter.splitDocuments(rawDocs);
  logWithTime(`Generados ${docs.length} fragmentos desde el PDF.`, "INGEST");
  return docs;
}
