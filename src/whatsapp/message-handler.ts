import { isBlacklisted } from "../database/blacklist.service";
import { getDb } from "../database/db";
import { getMemoryManager } from "../database/memory-manager";
import { getRAGEngine } from "../rag-engine";
import { getClient, type WaMessage } from "./baileys-client";

const BOT_NAME = "JR Muebles Agente";
const HUMAN_TAKE_DAYS = 4;

const HELP_TEXT = `🤖 *${BOT_NAME}*

¡Hola! Soy ${BOT_NAME}, el asistente virtual de JR Muebles. Puedo ayudarte con:

📝 *Comandos disponibles:*
/help - Mostrar este mensaje de ayuda
/reset - Limpiar mi memoria y empezar de nuevo

💬 *Puedo ayudarte con:*
- Información sobre nuestros muebles
- Precios y disponibilidad
- Recomendaciones según tus necesidades
- Cualquier pregunta sobre nuestros productos

💡 *¿Necesitas hablar con una persona?*
Escríbeme "/humano" y un agente te atenderá personalmente.

¡Escríbeme y con gusto te atenderé! 🪑`;

const HUMAN_TAKING_MESSAGE = `👤 He transferido tu solicitud a un agente humano. 

Un miembro de nuestro equipo se conectará pronto para ayudarte personalmente.

💬 Mientras esperas, sigo disponible si tienes otras preguntas.

¡Gracias por contactar JR Muebles! 🪑`;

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

    const ragEngine = await getRAGEngine();
    const response = await ragEngine.invoke({
      question: text,
      history,
      summary,
    });

    await memoryManager.addMessage(chatId, "assistant", response);

    const client = getClient();
    await client.sendText(chatId, response);

    console.log(`💬 ${chatId}: ${text}`);
    console.log(`🤖 Respuesta enviada`);

    return true;
  } catch (error) {
    console.error("❌ Error manejando mensaje:", error);
    return false;
  }
}
