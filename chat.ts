import { createInterface } from "node:readline/promises";
import { logWithTime } from "./src/logger";
import { generateSummary, getRAGEngine } from "./src/rag-engine";
import { WebSearchRetriever } from "./src/search-retriever";

// Colores ANSI
const BLUE = "\x1b[34m";
const GREEN = "\x1b[32m";
const RED = "\x1b[31m";
const RESET = "\x1b[0m";
const BOLD = "\x1b[1m";

async function startChat() {
  const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const args = process.argv.slice(2);
  const isWebMode = args.includes("--web");
  const isVerbose = args.includes("--verbose");
  const modeName = isWebMode ? "WEB (Internet)" : "LOCAL (Documentos)";
  const debugPrefix = isVerbose ? " [DEBUG ACTIVADO]" : "";

  console.log(
    `\n${GREEN}${BOLD}=== MODO CHAT RAG INICIADO (${modeName})${debugPrefix} ===${RESET}`,
  );
  console.log(`Escribe ${BLUE}"salir"${RESET} para terminar la sesión.\n`);

  // --- ESTADO DE MEMORIA ---
  const chatHistory: { q: string; a: string }[] = [];
  let summary = "";
  const WINDOW_SIZE = 3; // Cuántos mensajes recordamos exactamente

  try {
    const retriever = isWebMode ? new WebSearchRetriever({ k: 3 }) : undefined;
    const ragChain = await getRAGEngine(retriever, isVerbose);

    while (true) {
      const input = await rl.question(`${BLUE}${BOLD}Tú:${RESET} `);
      const cleanInput = input.trim();

      if (cleanInput.toLowerCase() === "salir") {
        console.log(`\n${GREEN}¡Hasta pronto! Saliendo del chat...${RESET}\n`);
        break;
      }

      if (!cleanInput) continue;

      // 1. Formateamos la "ventana" de historial (últimos N mensajes)
      const windowMessages = chatHistory.slice(-WINDOW_SIZE);
      const historyText = windowMessages
        .map((h) => `Humano: ${h.q}\nIA: ${h.a}`)
        .join("\n\n");

      if (windowMessages.length > 0) {
        logWithTime(
          `Window de memoria: ${windowMessages.length} mensajes`,
          "MEMORIA",
        );
      }

      // 2. Respuesta de la IA
      logWithTime("Pensando...", "CHAT");
      const response = await ragChain.invoke({
        question: cleanInput,
        history: historyText,
        summary: summary,
      });

      console.log(`\n${GREEN}${BOLD}IA:${RESET} ${response}\n`);

      // 3. ACTUALIZAMOS MEMORIA (Guardamos la pareja Q&A)
      chatHistory.push({ q: cleanInput, a: response });

      // 4. Si el historial crece, actualizamos el resumen
      // Importante: El resumen ahora recibirá el historial actualizado (incluyendo la respuesta actual)
      if (chatHistory.length >= WINDOW_SIZE) {
        logWithTime(
          "Actualizando resumen (compresión de memoria)...",
          "MEMORIA",
        );

        // Generamos un historial completo para que el resumen no pierda nada
        const fullHistory = chatHistory
          .map((h) => `Humano: ${h.q}\nIA: ${h.a}`)
          .join("\n\n");

        summary = await generateSummary(fullHistory, summary);
      }
    }
  } catch (error) {
    console.error(`${RED}Error fatal en el chat:${RESET}`, error);
  } finally {
    rl.close();
  }
}

// Iniciamos el chat
startChat();
