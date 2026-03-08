import { type BlacklistRow, getDb } from "./db";
import { normalizePhone } from "../utils/phone-utils";

export function addToBlacklist(
  phone: string,
  name?: string,
  reason?: string,
): boolean {
  const normalizedPhone = normalizePhone(phone);
  if (!normalizedPhone) {
    console.error(`❌ Número de teléfono inválido: ${phone}`);
    return false;
  }

  const db = getDb();
  try {
    const stmt = db.prepare(
      "INSERT OR REPLACE INTO blacklist (phone, name, reason) VALUES (?, ?, ?)",
    );
    stmt.run(normalizedPhone, name ?? null, reason ?? null);
    return true;
  } catch {
    return false;
  }
}

export function removeFromBlacklist(phone: string): boolean {
  const normalizedPhone = normalizePhone(phone);
  if (!normalizedPhone) {
    return false;
  }

  const db = getDb();
  try {
    const stmt = db.prepare("DELETE FROM blacklist WHERE phone = ?");
    const result = stmt.run(normalizedPhone);
    return result.changes > 0;
  } catch {
    return false;
  }
}

export function isBlacklisted(phone: string): boolean {
  const normalizedPhone = normalizePhone(phone);
  if (!normalizedPhone) {
    return false;
  }

  const db = getDb();
  const stmt = db.prepare("SELECT 1 FROM blacklist WHERE phone = ?");
  const row = stmt.get(normalizedPhone) as { 1: number } | undefined;
  return !!row;
}

export function getAllBlacklist(): BlacklistRow[] {
  const db = getDb();
  const stmt = db.prepare(
    "SELECT phone, name, reason, created_at FROM blacklist ORDER BY created_at DESC",
  );
  return stmt.all() as BlacklistRow[];
}

export function updateBlacklistInfo(
  phone: string,
  name?: string,
  reason?: string,
): boolean {
  const normalizedPhone = normalizePhone(phone);
  if (!normalizedPhone) {
    return false;
  }

  const db = getDb();
  try {
    const stmt = db.prepare(
      "UPDATE blacklist SET name = ?, reason = ? WHERE phone = ?",
    );
    const result = stmt.run(name ?? null, reason ?? null, normalizedPhone);
    return result.changes > 0;
  } catch {
    return false;
  }
}
