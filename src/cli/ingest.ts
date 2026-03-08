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

  // Parse arguments
  let source: string | null = null;
  let filePath: string | null = null;
  let directory: string | null = null;

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg.startsWith("--directory=") || arg.startsWith("--dir=")) {
      directory = arg.split("=")[1];
    } else if (arg === "--directory" || arg === "--dir") {
      directory = args[++i];
    } else if (!source && (arg === "pdf" || arg === "text")) {
      source = arg;
    } else if (!filePath && source && !directory) {
      filePath = arg;
    }
  }

  // Show help if no arguments
  if (!source && !directory) {
    console.log(`
Usage: yarn ingest <source> <path>
   or: yarn ingest <source> --directory <directory>

Sources:
  pdf <path>              - Ingest a PDF file
  text <path>             - Ingest a text file
  pdf --directory <dir>   - Ingest all PDF files in a directory
  text --directory <dir>  - Ingest all text files in a directory

Examples:
  yarn ingest pdf ./assets/muebles.pdf
  yarn ingest text ./assets/productos.txt
  yarn ingest pdf --directory ./docs
  yarn ingest text --dir ./assets/texts
`);
    process.exit(1);
  }

  // Process directory or single file
  if (directory) {
    await ingestDirectory(source!, directory);
  } else if (filePath) {
    await ingestFile(source!, filePath);
  } else {
    console.error("❌ Debes especificar un archivo o directorio");
    process.exit(1);
  }
}

async function ingestDirectory(source: string, directory: string) {
  const { readdirSync, statSync } = await import("node:fs");
  const { join, extname } = await import("node:path");

  console.log(`\n🚀 Scanning directory: ${directory}\n`);

  let files: string[];
  try {
    files = readdirSync(directory);
  } catch (error) {
    console.error(`❌ Error reading directory: ${error}`);
    process.exit(1);
  }

  // Filter files by type
  const validExtensions = source === "pdf" ? [".pdf"] : [".txt", ".md"];
  const targetFiles = files
    .filter((file) => {
      const ext = extname(file).toLowerCase();
      return validExtensions.includes(ext);
    })
    .map((file) => join(directory, file));

  if (targetFiles.length === 0) {
    console.log(`ℹ️ No ${source} files found in ${directory}`);
    return;
  }

  console.log(`📁 Found ${targetFiles.length} ${source} file(s):\n`);
  for (const file of targetFiles) {
    console.log(`  - ${file}`);
  }
  console.log("");

  // Process each file
  for (const file of targetFiles) {
    await ingestFile(source, file);
  }

  console.log(
    `\n✅ Directory ingestion completed! Processed ${targetFiles.length} files.\n`,
  );
}

async function ingestFile(source: string, filePath: string) {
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

  logWithTime(`✅ Ingestion completed: ${filePath}`, "INGEST");
}

doIngest().catch((err) => {
  console.error("❌ Ingestion failed:", err);
  process.exit(1);
});
