import { type BlacklistRow, getDb } from "./db";

export function addToBlacklist(phone: string): boolean {
  const db = getDb();
  try {
    const stmt = db.prepare(
      "INSERT OR IGNORE INTO blacklist (phone) VALUES (?)",
    );
    stmt.run(phone);
    return true;
  } catch {
    return false;
  }
}

export function removeFromBlacklist(phone: string): boolean {
  const db = getDb();
  try {
    const stmt = db.prepare("DELETE FROM blacklist WHERE phone = ?");
    const result = stmt.run(phone);
    return result.changes > 0;
  } catch {
    return false;
  }
}

export function isBlacklisted(phone: string): boolean {
  const db = getDb();
  const stmt = db.prepare("SELECT 1 FROM blacklist WHERE phone = ?");
  const row = stmt.get(phone) as { 1: number } | undefined;
  return !!row;
}

export function getAllBlacklist(): BlacklistRow[] {
  const db = getDb();
  const stmt = db.prepare(
    "SELECT phone, created_at FROM blacklist ORDER BY created_at DESC",
  );
  return stmt.all() as BlacklistRow[];
}
