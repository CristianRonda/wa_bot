import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { Document } from "@langchain/core/documents";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { logWithTime } from "./logger";

export async function processText(rawText: string) {
  // Chunking mejorado: chunks más pequeños (500-600 chars) para mejor precisión en búsquedas
  // Reduces tokens inyectados al RAG cuando se recuperan documentos
  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 500,
    chunkOverlap: 100,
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

  // Chunking mejorado: chunks más pequeños (500-600 chars) para mejor precisión en búsquedas
  // Reduces tokens inyectados al RAG cuando se recuperan documentos
  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 500,
    chunkOverlap: 100,
  });

  const docs = await splitter.splitDocuments(rawDocs);
  logWithTime(`Generados ${docs.length} fragmentos desde el PDF.`, "INGEST");
  return docs;
}
