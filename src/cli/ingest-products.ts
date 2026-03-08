import "dotenv/config";
import type { Document } from "@langchain/core/documents";
import { connect } from "vectordb";
import { embeddings } from "../embeddings";
import { logWithTime } from "../logger";

const TABLE_NAME = "ecuador_info";
const DB_PATH = "./.lancedb";

interface Product {
  id: string;
  name: string;
  description: string;
  category: string;
  priceRange: string;
  images?: string[];
  features?: string[];
  material: string;
  dimensions?: string;
}

/**
 * Convierte productos en documentos optimizados para RAG
 * Formato conciso para ahorrar tokens:
 * "[Nombre] | Cat: [categoría] | Material: [material] | Precio: [precio] | [descripción] | Características: [features]"
 */
function productToDocument(product: Product): Document {
  // Crear un documento conciso pero informativo
  const parts: string[] = [
    `Producto: ${product.name}`,
    `Categoría: ${product.category}`,
    `Material: ${product.material}`,
    `Precio: ${product.priceRange}`,
  ];

  if (product.dimensions) {
    parts.push(`Dimensiones: ${product.dimensions}`);
  }

  parts.push(`Descripción: ${product.description}`);

  if (product.features && product.features.length > 0) {
    parts.push(`Características: ${product.features.join(", ")}`);
  }

  const pageContent = parts.join(" | ");

  return new Document({
    pageContent,
    metadata: {
      source: "products_catalog",
      product_id: product.id,
      category: product.category,
      material: product.material,
      price_range: product.priceRange,
      product_name: product.name,
    },
  });
}

async function ingestProducts(productsPath: string) {
  console.log(`\n🚀 Starting product ingestion from: ${productsPath}\n`);

  try {
    // Importar dinámicamente el archivo de productos
    const productsModule = await import(productsPath);
    const products: Product[] =
      productsModule.products || productsModule.default;

    if (!Array.isArray(products) || products.length === 0) {
      console.error(
        "❌ No se encontró un array válido de productos en el archivo",
      );
      process.exit(1);
    }

    console.log(`📦 Found ${products.length} products\n`);

    // Convertir productos a documentos
    const docs = products.map(productToDocument);

    // Generar embeddings
    const aiEmbeddings = embeddings();
    logWithTime(
      `Generating embeddings for ${docs.length} products...`,
      "INGEST",
    );
    const texts = docs.map((d) => d.pageContent);
    const vectors = await aiEmbeddings.embedDocuments(texts);

    // Preparar datos para LanceDB con metadata extendida
    const data = docs.map((doc, i) => ({
      vector: vectors[i],
      text: doc.pageContent,
      source: String(doc.metadata.source),
      page: 0,
      // Metadata adicional para filtrado inteligente
      product_id: String(doc.metadata.product_id),
      category: String(doc.metadata.category),
      material: String(doc.metadata.material),
      price_range: String(doc.metadata.price_range),
      product_name: String(doc.metadata.product_name),
    }));

    // Conectar a LanceDB y guardar
    const db = await connect(DB_PATH);
    const tableNames = await db.tableNames();

    if (tableNames.includes(TABLE_NAME)) {
      logWithTime("Adding products to existing table...", "INGEST");
      const table = await db.openTable(TABLE_NAME);
      await table.add(data);
    } else {
      logWithTime("Creating new table with products...", "INGEST");
      await db.createTable(TABLE_NAME, data);
    }

    logWithTime(
      `✅ Products ingestion completed! Added ${products.length} products to vector database`,
      "INGEST",
    );

    // Mostrar resumen por categoría
    const categoryCounts = products.reduce(
      (acc, p) => {
        acc[p.category] = (acc[p.category] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>,
    );

    console.log("\n📊 Summary by category:");
    for (const [category, count] of Object.entries(categoryCounts)) {
      console.log(`  - ${category}: ${count} products`);
    }
    console.log("");
  } catch (error) {
    console.error("❌ Error during product ingestion:", error);
    process.exit(1);
  }
}

// Main execution
const args = process.argv.slice(2);

if (args.length === 0) {
  console.log(`
Usage: yarn ingest:products <path-to-products-file>

Examples:
  yarn ingest:products ./products.ts
  yarn ingest:products ./data/productos.json

The file should export an array named 'products' with the Product interface:
{
  id: string;
  name: string;
  description: string;
  category: string;
  priceRange: string;
  material: string;
  features?: string[];
  dimensions?: string;
}
`);
  process.exit(1);
}

const productsPath = args[0];
ingestProducts(productsPath).catch((err) => {
  console.error("❌ Product ingestion failed:", err);
  process.exit(1);
});
