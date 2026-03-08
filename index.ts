import { logWithTime } from "./src/logger";
import { getRAGEngine } from "./src/rag-engine";
import { WebSearchRetriever } from "./src/search-retriever";

async function main() {
  const args = process.argv.slice(2);
  const isWebMode = args.includes("--web");
  const queryArgs = args.filter((a) => a !== "--web");

  const userQuestion = queryArgs[0];

  if (!userQuestion) {
    console.error("Por favor, proporciona una pregunta.");
    process.exit(1);
  }

  const modeName = isWebMode ? "WEB (Internet)" : "LOCAL (Documentos)";
  logWithTime(`Iniciando Asistente de Investigación en modo ${modeName}...`);

  try {
    // 1. Elegir el repartidor (Retriever)
    const retriever = isWebMode ? new WebSearchRetriever({ k: 3 }) : undefined;

    // 2. Obtener el motor RAG (inyectando el retriever si es web)
    const ragChain = await getRAGEngine(retriever);

    // 3. Ejecutar la cadena LCEL
    const response = await ragChain.invoke({
      question: userQuestion,
      history: "",
      summary: "",
    });

    console.log("\n==================================================");
    console.log(`PREGUNTA: ${userQuestion}`);
    console.log("--------------------------------------------------");
    console.log(`IA: ${response}`);
    console.log("==================================================\n");
  } catch (error) {
    console.error("Error en la ejecución:", error);
  }

  logWithTime("Ejecución finalizada.");
}

main();
