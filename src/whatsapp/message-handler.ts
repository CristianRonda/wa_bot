import { AdaptiveRetriever } from "../adaptive-retrieval";
import { isBlacklisted } from "../database/blacklist.service";
import { getDb } from "../database/db";
import { getMemoryManager } from "../database/memory-manager";
import { saveTokenUsage } from "../database/token.service";
import { isWhitelisted } from "../database/whitelist.service";
import { invokeRAGWithTokens } from "../rag-engine";
import { classifyIntention, PREDEFINED_RESPONSES } from "../router";
import { getClient, type WaMessage } from "./baileys-client";

const BOT_NAME = "JR Muebles";
const HUMAN_TAKE_DAYS = 4;

// --- Estrategia de Agrupación de Mensajes ---
interface UserBuffer {
  messages: string[];
  timer: NodeJS.Timeout;
}
const userBuffers = new Map<string, UserBuffer>();
const GROUPING_TIMEOUT_MS =
  Number(process.env.MESSAGE_GROUPING_TIMEOUT_MS) || 8000;
const SEND_IMMEDIATE_FEEDBACK = process.env.SEND_IMMEDIATE_FEEDBACK === "true";
// --- Fin de la Estrategia ---

const HELP_TEXT = `👋 *${BOT_NAME} - Asistente Virtual*

Soy el asistente del taller del Maestro Jorge Ronda (ex-Palacio de Gobierno). Estoy aquí para ayudarte a encontrar el mueble perfecto.

*Puedo ayudarte con:*
• Información de productos y precios
• Recomendaciones según tus necesidades
• Ubicación, horarios y formas de pago
• Ver nuestro catálogo completo

*Comandos disponibles:*
/help - Ver este mensaje
/reset - Empezar conversación nueva
/humano - Hablar con el Maestro Jorge

📍 Sur de Quito, Rumichaca Ñan y Cusubamba
📍 Google Maps: https://maps.app.goo.gl/dN7fRuacg6HVAjEj9
🌐 Catálogo: https://jrmuebles.vercel.app/catalogo

¿Qué tipo de mueble estás buscando?`;

const HUMAN_TAKING_MESSAGE = `👤 *Transferido al Maestro Jorge*

Perfecto, he avisado al equipo. El Maestro Jorge o un miembro del taller te atenderá personalmente muy pronto.

Mientras esperas, puedes ver nuestro catálogo completo:
https://jrmuebles.vercel.app/catalogo

¡Gracias por confiar en JR Muebles! 🪑`;

export function isImageMessage(msg: WaMessage): boolean {
  return !!msg.message?.imageMessage;
}

export function isAudioMessage(msg: WaMessage): boolean {
  return !!msg.message?.audioMessage;
}

export function getText(message: WaMessage["message"]): string | null {
  return message?.conversation || message?.extendedTextMessage?.text || null;
}

export function isHumanTaking(chatId: string): boolean {
  const db = getDb();
  const row = db
    .prepare(
      "SELECT human_taking, human_taking_at FROM user_contexts WHERE chat_id = ?",
    )
    .get(chatId) as
    | { human_taking: number; human_taking_at: string }
    | undefined;

  if (!row || !row.human_taking) {
    return false;
  }

  const takingAt = new Date(row.human_taking_at);
  const now = new Date();
  const diffDays = (now.getTime() - takingAt.getTime()) / (1000 * 60 * 60 * 24);

  if (diffDays > HUMAN_TAKE_DAYS) {
    db.prepare(
      "UPDATE user_contexts SET human_taking = 0 WHERE chat_id = ?",
    ).run(chatId);
    return false;
  }

  return true;
}

export function setHumanTaking(chatId: string, taking: boolean): void {
  const db = getDb();
  const contextExists = db
    .prepare("SELECT 1 FROM user_contexts WHERE chat_id = ?")
    .get(chatId);

  if (!contextExists) {
    db.prepare(
      "INSERT INTO user_contexts (chat_id, summary, human_taking, human_taking_at) VALUES (?, NULL, ?, datetime('now'))",
    ).run(chatId, taking ? 1 : 0);
  } else {
    db.prepare(
      "UPDATE user_contexts SET human_taking = ?, human_taking_at = datetime('now') WHERE chat_id = ?",
    ).run(taking ? 1 : 0, chatId);
  }
}

export async function handleCommand(
  text: string,
  chatId: string,
): Promise<string | null> {
  const command = text.trim().toLowerCase();

  if (command === "/help") {
    return HELP_TEXT;
  }

  if (command === "/reset") {
    const db = getDb();
    db.prepare("DELETE FROM chat_messages WHERE chat_id = ?").run(chatId);
    db.prepare("DELETE FROM user_contexts WHERE chat_id = ?").run(chatId);
    // Limpiar también el buffer de mensajes agrupados si existe
    if (userBuffers.has(chatId)) {
      clearTimeout(userBuffers.get(chatId)?.timer);
      userBuffers.delete(chatId);
    }
    return "✅ He limpiado tu historial. ¡Empezamos de nuevo! ¿En qué puedo ayudarte?";
  }

  if (command === "/humano") {
    setHumanTaking(chatId, true);
    return HUMAN_TAKING_MESSAGE;
  }

  return null;
}

async function processGroupedMessages(chatId: string) {
  const buffer = userBuffers.get(chatId);
  if (!buffer) return;

  const concatenatedText = buffer.messages.join("\n\n");
  // Limpiar el buffer para este usuario
  userBuffers.delete(chatId);

  try {
    console.log(
      `⏳ Procesando texto agrupado para ${chatId}: "${concatenatedText}"`,
    );

    // 1. CLASIFICAR LA INTENCIÓN del usuario (con contexto de conversación)
    const memoryManager = getMemoryManager();
    const { history } = await memoryManager.formatForRAG(chatId);

    const intention = await classifyIntention(concatenatedText, history);
    console.log(
      `🔀 Intención clasificada: ${intention.category} (confianza: ${intention.confidence}%)`,
    );

    const client = getClient();

    // 2. MANEJO ESPECIAL: Mensajes muy cortos sin contexto claro
    if (intention.category === "otro" && concatenatedText.length < 10) {
      const clarificationMessage =
        "No entendí tu mensaje. ¿Podrías escribir con más detalle qué estás buscando?";

      await memoryManager.addMessage(chatId, "user", concatenatedText);
      await memoryManager.addMessage(chatId, "assistant", clarificationMessage);
      await client.sendText(chatId, clarificationMessage);

      console.log(`💬 ${chatId}: ${concatenatedText}`);
      console.log(
        `❓ Mensaje ambiguo, solicitando clarificación - 0 tokens gastados`,
      );
      return;
    }

    // 3. ENRUTAMIENTO según la intención
    const predefinedResponse = PREDEFINED_RESPONSES[intention.category];

    if (
      predefinedResponse &&
      intention.category !== "pregunta_producto" &&
      intention.category !== "otro"
    ) {
      // Categorías con respuesta predefinida (0 tokens gastados)
      await memoryManager.addMessage(chatId, "user", concatenatedText);
      await memoryManager.addMessage(chatId, "assistant", predefinedResponse);

      await client.sendText(chatId, predefinedResponse);

      console.log(`💬 ${chatId}: ${concatenatedText}`);
      console.log(
        `✨ Respuesta predefinida (${intention.category}) - 0 tokens gastados`,
      );

      // Casos especiales: transferir a humano para quejas
      if (intention.category === "queja") {
        setHumanTaking(chatId, true);
      }

      return;
    }

    // 4. ENRUTAMIENTO A RAG para preguntas de productos y otros
    await memoryManager.addMessage(chatId, "user", concatenatedText);

    const { history: _history, summary } =
      await memoryManager.formatForRAG(chatId);

    // Invoke RAG with adaptive retrieval and token tracking
    const adaptiveRetriever = AdaptiveRetriever.getRetriever(
      concatenatedText,
      false,
    );
    const { response, tokenUsage, cached } = await invokeRAGWithTokens(
      concatenatedText,
      _history,
      summary,
      adaptiveRetriever,
    );

    await memoryManager.addMessage(chatId, "assistant", response);

    // Save token usage for cost tracking (skip if cached)
    if (!cached) {
      saveTokenUsage(
        chatId,
        tokenUsage.model,
        tokenUsage.inputTokens,
        tokenUsage.outputTokens,
      );
    }

    await client.sendText(chatId, response);

    console.log(`💬 ${chatId}: ${concatenatedText}`);
    if (cached) {
      console.log(
        `✨ Respuesta desde caché (0 tokens gastados) - Intención: ${intention.category}`,
      );
    } else {
      console.log(
        `🤖 Respuesta enviada (${intention.category}) | Respuesta: ${response} | Context:  | Tokens: ${tokenUsage.totalTokens} (input: ${tokenUsage.inputTokens}, output: ${tokenUsage.outputTokens})`,
      );
    }
  } catch (error) {
    console.error(
      `❌ Error procesando mensaje agrupado para ${chatId}:`,
      error,
    );
    // Opcional: enviar un mensaje de error al usuario.
    // const client = getClient();
    // await client.sendText(chatId, "Lo siento, ocurrió un error al procesar tu solicitud.");
  }
}

export async function handleIncomingMessage(msg: WaMessage): Promise<boolean> {
  try {
    const { key, message } = msg;

    if (key.fromMe) {
      return false;
    }

    const chatId = key.remoteJid;

    if (!chatId) {
      return false;
    }

    if (isBlacklisted(chatId)) {
      console.log(`ℹ️ Mensaje ignorado (blacklist): ${chatId}`);
      return false;
    }

    // QA whitelist mode: only respond to whitelisted numbers
    const qaWhitelistOnly = process.env.QA_WHITELIST_ONLY === "true";
    if (qaWhitelistOnly && !isWhitelisted(chatId)) {
      console.log(`ℹ️ Mensaje ignorado (no está en whitelist QA): ${chatId}`);
      return false;
    }

    if (isHumanTaking(chatId)) {
      console.log(`ℹ️ Mensaje ignorado (humano atendiendo): ${chatId}`);
      return false;
    }

    const text = getText(message);

    // --- Lógica de Manejo de Mensajes No Textuales y Comandos (sin agrupación) ---
    if (!text) {
      const isImage = isImageMessage(msg);
      const isAudio = isAudioMessage(msg);

      if (isImage || isAudio) {
        setHumanTaking(chatId, true);
        const client = getClient();
        const mediaType = isAudio ? "audio" : "imagen";
        await client.sendText(
          chatId,
          `👋 Has enviado un ${mediaType}. Un agente humano te atenderá pronto para asistirte mejor con este contenido.\n\n💬 Mientras esperas, si tienes alguna consulta escrita, con gusto te atenderé.`,
        );
        console.log(
          `📎 ${mediaType} recibido, transferido a humano: ${chatId}`,
        );
        return true;
      }
      return false;
    }

    if (text.startsWith("/")) {
      const commandResponse = await handleCommand(text, chatId);
      if (commandResponse) {
        const client = getClient();
        await client.sendText(chatId, commandResponse);
        return true;
      }
      // Si el comando no es válido, no hacemos nada.
      return false;
    }
    // --- Fin de la Lógica de Manejo Inmediato ---

    // --- Nueva Lógica de Agrupación de Mensajes ---
    const existingBuffer = userBuffers.get(chatId);

    if (existingBuffer) {
      // Si ya hay un buffer, reiniciamos el temporizador y añadimos el mensaje
      clearTimeout(existingBuffer.timer);
      existingBuffer.messages.push(text);
      existingBuffer.timer = setTimeout(() => {
        processGroupedMessages(chatId);
      }, GROUPING_TIMEOUT_MS);
      userBuffers.set(chatId, existingBuffer);
    } else {
      // Si no hay buffer, es el primer mensaje de una posible secuencia
      if (SEND_IMMEDIATE_FEEDBACK) {
        const client = getClient();
        // 1. Enviar feedback inmediato
        await client.sendText(
          chatId,
          "¡Hola! Te leo. Tómate tu tiempo para escribir, procesaré tu consulta cuando hagas una pausa.",
        );
      }

      // 2. Crear un nuevo buffer y temporizador
      const newTimer = setTimeout(() => {
        processGroupedMessages(chatId);
      }, GROUPING_TIMEOUT_MS);

      userBuffers.set(chatId, {
        messages: [text],
        timer: newTimer,
      });
    }

    return true;
  } catch (error) {
    console.error("❌ Error manejando mensaje:", error);
    return false;
  }
}
