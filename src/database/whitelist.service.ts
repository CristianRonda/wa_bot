import { getDb, type WhitelistRow } from "./db";
import { normalizePhone } from "../utils/phone-utils";

export function addToWhitelist(phone: string, name: string): boolean {
  const normalizedPhone = normalizePhone(phone);
  if (!normalizedPhone) {
    console.error(`❌ Número de teléfono inválido: ${phone}`);
    return false;
  }

  const db = getDb();
  try {
    const stmt = db.prepare(
      "INSERT OR REPLACE INTO whitelist (phone, name) VALUES (?, ?)",
    );
    stmt.run(normalizedPhone, name);
    return true;
  } catch {
    return false;
  }
}

export function removeFromWhitelist(phone: string): boolean {
  const normalizedPhone = normalizePhone(phone);
  if (!normalizedPhone) {
    return false;
  }

  const db = getDb();
  try {
    const stmt = db.prepare("DELETE FROM whitelist WHERE phone = ?");
    const result = stmt.run(normalizedPhone);
    return result.changes > 0;
  } catch {
    return false;
  }
}

export function isWhitelisted(phone: string): boolean {
  const normalizedPhone = normalizePhone(phone);
  if (!normalizedPhone) {
    return false;
  }

  const db = getDb();
  const stmt = db.prepare("SELECT 1 FROM whitelist WHERE phone = ?");
  const row = stmt.get(normalizedPhone) as { 1: number } | undefined;
  return !!row;
}

export function getAllWhitelist(): WhitelistRow[] {
  const db = getDb();
  const stmt = db.prepare(
    "SELECT phone, name, created_at FROM whitelist ORDER BY created_at DESC",
  );
  return stmt.all() as WhitelistRow[];
}

export function getWhitelistCount(): number {
  const db = getDb();
  const stmt = db.prepare("SELECT COUNT(*) as count FROM whitelist");
  const result = stmt.get() as { count: number };
  return result.count;
}
