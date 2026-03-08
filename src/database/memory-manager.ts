import {
  addMessage,
  getContext,
  getMessages,
  updateSummary,
} from "./context.service";
import type { ChatMessageRow } from "./db";

const WINDOW_SIZE = 3;

export interface UserContext {
  messages: Array<{
    role: "user" | "assistant";
    content: string;
  }>;
  summary: string;
}

export class MemoryManager {
  async getUserContext(chatId: string): Promise<UserContext> {
    const context = getContext(chatId);
    const messages = getMessages(chatId, WINDOW_SIZE);

    return {
      messages: messages.reverse().map((m: ChatMessageRow) => ({
        role: m.role,
        content: m.content,
      })),
      summary: context?.summary ?? "",
    };
  }

  async addMessage(
    chatId: string,
    role: "user" | "assistant",
    content: string,
  ): Promise<void> {
    addMessage(chatId, role, content);

    const messages = getMessages(chatId, WINDOW_SIZE + 1);
    if (messages.length > WINDOW_SIZE) {
      await this.updateSummary(chatId);
    }
  }

  async formatForRAG(
    chatId: string,
  ): Promise<{ history: string; summary: string }> {
    const context = await this.getUserContext(chatId);

    const history = context.messages
      .map((m) => `${m.role}: ${m.content}`)
      .join("\n");

    return {
      history: history || "No hay historial previo.",
      summary: context.summary || "No hay resumen previo.",
    };
  }

  async updateSummary(chatId: string): Promise<void> {
    const messages = getMessages(chatId, WINDOW_SIZE);
    const context = getContext(chatId);

    const history = messages
      .reverse()
      .map((m: ChatMessageRow) => `${m.role}: ${m.content}`)
      .join("\n");

    const { generateSummary } = await import("../rag-engine");
    const newSummary = await generateSummary(history, context?.summary || "");

    updateSummary(chatId, newSummary);
  }
}

let memoryManagerInstance: MemoryManager | null = null;

export function getMemoryManager(): MemoryManager {
  if (!memoryManagerInstance) {
    memoryManagerInstance = new MemoryManager();
  }
  return memoryManagerInstance;
}
