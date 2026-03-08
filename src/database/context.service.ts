import { type ChatMessageRow, getDb, type UserContextRow } from "./db";

export function createContext(chatId: string): UserContextRow {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO user_contexts (chat_id, summary, updated_at)
    VALUES (?, NULL, datetime('now'))
    ON CONFLICT(chat_id) DO UPDATE SET updated_at = datetime('now')
  `);
  stmt.run(chatId);
  return getContext(chatId)!;
}

export function getContext(chatId: string): UserContextRow | null {
  const db = getDb();
  const stmt = db.prepare(
    "SELECT chat_id, summary, updated_at FROM user_contexts WHERE chat_id = ?",
  );
  return stmt.get(chatId) as UserContextRow | null;
}

export function addMessage(
  chatId: string,
  role: "user" | "assistant",
  content: string,
): void {
  const db = getDb();
  createContext(chatId);
  const stmt = db.prepare(`
    INSERT INTO chat_messages (chat_id, role, content)
    VALUES (?, ?, ?)
  `);
  stmt.run(chatId, role, content);
}

export function getMessages(chatId: string, limit = 100): ChatMessageRow[] {
  const db = getDb();
  const stmt = db.prepare(`
    SELECT id, chat_id, role, content, created_at 
    FROM chat_messages 
    WHERE chat_id = ? 
    ORDER BY created_at DESC 
    LIMIT ?
  `);
  return stmt.all(chatId, limit) as ChatMessageRow[];
}

export function updateSummary(chatId: string, summary: string): void {
  const db = getDb();
  const stmt = db.prepare(`
    UPDATE user_contexts 
    SET summary = ?, updated_at = datetime('now')
    WHERE chat_id = ?
  `);
  stmt.run(summary, chatId);
}

export function clearOldContexts(days = 30): number {
  const db = getDb();
  const stmt = db.prepare(`
    DELETE FROM user_contexts 
    WHERE updated_at < datetime('now', '-' || ? || ' days')
  `);
  const result = stmt.run(days);
  return result.changes;
}
