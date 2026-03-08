import "dotenv/config";
import type { Document } from "@langchain/core/documents";
import { connect } from "vectordb";
import { embeddings } from "../embeddings";
import { processPDF, processText } from "../ingestion";
import { logWithTime } from "../logger";

const TABLE_NAME = "ecuador_info";
const DB_PATH = "./.lancedb";

async function doIngest() {
  const args = process.argv.slice(2);
  const source = args[0];
  const filePath = args[1];

  if (!source || !filePath) {
    console.log(`
Usage: yarn ingest <source> <path>

Sources:
  pdf <path>   - Ingest a PDF file
  text <path>  - Ingest a text file

Example:
  yarn ingest pdf ./assets/muebles.pdf
  yarn ingest text ./assets/productos.txt
`);
    process.exit(1);
  }

  console.log(`\n🚀 Starting ingestion: ${source} -> ${filePath}\n`);

  let docs: Document[];
  if (source === "pdf") {
    docs = await processPDF(filePath);
  } else if (source === "text") {
    const { readFileSync } = await import("node:fs");
    const text = readFileSync(filePath, "utf-8");
    docs = await processText(text);
  } else {
    console.error(`Unknown source: ${source}`);
    process.exit(1);
  }

  const aiEmbeddings = embeddings();
  logWithTime(`Generating embeddings for ${docs.length} chunks...`, "INGEST");
  const texts = docs.map((d: { pageContent: string }) => d.pageContent);
  const vectors = await aiEmbeddings.embedDocuments(texts);

  const data = docs.map(
    (
      doc: {
        pageContent: string;
        metadata: {
          source?: unknown;
          page?: unknown;
          loc?: { pageNumber?: unknown };
        };
      },
      i: number,
    ) => ({
      vector: vectors[i],
      text: doc.pageContent,
      source: String(doc.metadata.source ?? filePath),
      page: Number(doc.metadata.loc?.pageNumber ?? doc.metadata.page ?? 0),
    }),
  );

  const db = await connect(DB_PATH);
  const tableNames = await db.tableNames();

  if (tableNames.includes(TABLE_NAME)) {
    logWithTime("Adding to existing table...", "INGEST");
    const table = await db.openTable(TABLE_NAME);
    await table.add(data);
  } else {
    logWithTime("Creating new table...", "INGEST");
    await db.createTable(TABLE_NAME, data);
  }

  logWithTime("✅ Ingestion completed successfully!", "INGEST");
}

doIngest().catch((err) => {
  console.error("❌ Ingestion failed:", err);
  process.exit(1);
});
