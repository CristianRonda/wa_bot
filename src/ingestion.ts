import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { Document } from "@langchain/core/documents";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { logWithTime } from "./logger";

export async function processText(rawText: string) {
  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 1000,
    chunkOverlap: 200,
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

  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 1000,
    chunkOverlap: 200,
  });

  const docs = await splitter.splitDocuments(rawDocs);
  logWithTime(`Generados ${docs.length} fragmentos desde el PDF.`, "INGEST");
  return docs;
}
