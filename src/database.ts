import { existsSync, mkdirSync, rmSync } from "node:fs";
import type { Table } from "vectordb";
import { connect } from "vectordb";
import { embeddings } from "./embeddings";
import { processPDF } from "./ingestion";
import { logWithTime } from "./logger";

const DB_PATH = "./.lancedb";
const TABLE_NAME = "ecuador_info";

let cachedTable: Table | null = null;

export async function getVectorStore() {
  if (cachedTable) return cachedTable;

  if (!existsSync(DB_PATH)) {
    mkdirSync(DB_PATH);
  }

  const db = await connect(DB_PATH);
  const tableNames = await db.tableNames();

  if (tableNames.includes(TABLE_NAME)) {
    logWithTime("Cargando base de datos existente...", "DB");
    cachedTable = await db.openTable(TABLE_NAME);
    return cachedTable;
  }

  logWithTime("No se detectó base de datos. Iniciando ingesta única...", "DB");

  const rawDocs = await processPDF("./assets/pdf/info.pdf");

  // Generar TODOS los embeddings de una vez
  const aiEmbeddings = embeddings();
  logWithTime(
    `Generando embeddings para ${rawDocs.length} fragmentos...`,
    "DB",
  );
  const texts = rawDocs.map((d) => d.pageContent);
  const vectors = await aiEmbeddings.embedDocuments(texts);

  // Construir los datos con un esquema uniforme
  const data = rawDocs.map((doc, i) => ({
    vector: vectors[i],
    text: doc.pageContent,
    source: String(doc.metadata.source ?? "unknown"),
    page: Number(doc.metadata.loc?.pageNumber ?? doc.metadata.page ?? 0),
  }));

  logWithTime("Creando tabla en LanceDB...", "DB");
  cachedTable = await db.createTable(TABLE_NAME, data);

  logWithTime("¡Base de datos persistida con éxito!", "DB");
  return cachedTable;
}

/**
 * Busca documentos similares en la base de datos vectorial.
 */
export async function similaritySearch(question: string, k = 5) {
  const table = await getVectorStore();
  const aiEmbeddings = embeddings();

  logWithTime("Generando embedding de la pregunta...", "DB");
  const queryVector = await aiEmbeddings.embedQuery(question);

  logWithTime("Buscando documentos similares...", "DB");
  const results = await table.search(queryVector).limit(k).execute();

  return results.map((r: Record<string, unknown>) => ({
    pageContent: r.text as string,
    metadata: { source: r.source as string, page: r.page as number },
  }));
}

/**
 * Elimina la base de datos local para forzar una re-ingesta.
 */
export function resetDatabase() {
  if (existsSync(DB_PATH)) {
    rmSync(DB_PATH, { recursive: true });
    cachedTable = null;
    logWithTime(
      "Base de datos eliminada. Se regenerará en la próxima ejecución.",
      "DB",
    );
  }
}
