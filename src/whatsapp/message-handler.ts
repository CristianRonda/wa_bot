import { isBlacklisted } from "../database/blacklist.service";
import { getDb } from "../database/db";
import { getMemoryManager } from "../database/memory-manager";
import { saveTokenUsage } from "../database/token.service";
import { isWhitelisted } from "../database/whitelist.service";
import { invokeRAGWithTokens } from "../rag-engine";
import { getClient, type WaMessage } from "./baileys-client";
import { AdaptiveRetriever } from "../adaptive-retrieval";

const BOT_NAME = "JR Muebles";
const HUMAN_TAKE_DAYS = 4;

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
    return "✅ He limpiado tu historial. ¡Empezamos de nuevo! ¿En qué puedo ayudarte?";
  }

  if (command === "/humano") {
    setHumanTaking(chatId, true);
    return HUMAN_TAKING_MESSAGE;
  }

  return null;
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
    }

    const memoryManager = getMemoryManager();
    await memoryManager.addMessage(chatId, "user", text);

    const { history, summary } = await memoryManager.formatForRAG(chatId);

    // Invoke RAG with adaptive retrieval and token tracking
    const adaptiveRetriever = AdaptiveRetriever.getRetriever(text, false);
    const { response, tokenUsage, cached } = await invokeRAGWithTokens(
      text,
      history,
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

    const client = getClient();
    await client.sendText(chatId, response);

    console.log(`💬 ${chatId}: ${text}`);
    if (cached) {
      console.log(`✨ Respuesta desde caché (0 tokens gastados)`);
    } else {
      console.log(
        `🤖 Respuesta enviada | Tokens: ${tokenUsage.totalTokens} (input: ${tokenUsage.inputTokens}, output: ${tokenUsage.outputTokens})`,
      );
    }

    return true;
  } catch (error) {
    console.error("❌ Error manejando mensaje:", error);
    return false;
  }
}
