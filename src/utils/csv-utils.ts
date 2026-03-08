import { readFileSync, writeFileSync } from "node:fs";

export interface CSVBlacklistRow {
  phone: string;
  name: string;
  reason?: string;
}

export interface CSVWhitelistRow {
  phone: string;
  name: string;
}

/**
 * Normalizes phone number format
 * Removes spaces, dashes, and ensures + prefix if not present
 */
export function normalizePhone(phone: string): string {
  // Remove spaces, dashes, parentheses
  let normalized = phone.replace(/[\s\-()]/g, "");

  // If doesn't start with +, add it
  if (!normalized.startsWith("+")) {
    normalized = `+${normalized}`;
  }

  return normalized;
}

/**
 * Parses CSV content for blacklist
 * Expected format: phone,name[,reason]
 */
export function parseBlacklistCSV(content: string): CSVBlacklistRow[] {
  const lines = content.split("\n").filter((line) => line.trim() !== "");
  const rows: CSVBlacklistRow[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    // Skip header row if present
    if (i === 0 && line.toLowerCase().startsWith("phone")) {
      continue;
    }

    // Parse CSV line (simple parser, doesn't handle quoted commas)
    const parts = line.split(",").map((p) => p.trim());

    if (parts.length < 2) {
      console.warn(`⚠️ Línea ${i + 1} ignorada (formato inválido): ${line}`);
      continue;
    }

    const [phone, name, reason] = parts;

    if (!phone || !name) {
      console.warn(`⚠️ Línea ${i + 1} ignorada (faltan datos): ${line}`);
      continue;
    }

    rows.push({
      phone: normalizePhone(phone),
      name,
      reason: reason || undefined,
    });
  }

  return rows;
}

/**
 * Parses CSV content for whitelist
 * Expected format: phone,name
 */
export function parseWhitelistCSV(content: string): CSVWhitelistRow[] {
  const lines = content.split("\n").filter((line) => line.trim() !== "");
  const rows: CSVWhitelistRow[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    // Skip header row if present
    if (i === 0 && line.toLowerCase().startsWith("phone")) {
      continue;
    }

    // Parse CSV line
    const parts = line.split(",").map((p) => p.trim());

    if (parts.length < 2) {
      console.warn(`⚠️ Línea ${i + 1} ignorada (formato inválido): ${line}`);
      continue;
    }

    const [phone, name] = parts;

    if (!phone || !name) {
      console.warn(`⚠️ Línea ${i + 1} ignorada (faltan datos): ${line}`);
      continue;
    }

    rows.push({
      phone: normalizePhone(phone),
      name,
    });
  }

  return rows;
}

/**
 * Reads and parses a blacklist CSV file
 */
export function importBlacklistCSV(filePath: string): CSVBlacklistRow[] {
  try {
    const content = readFileSync(filePath, "utf-8");
    return parseBlacklistCSV(content);
  } catch (error) {
    console.error(`❌ Error leyendo archivo ${filePath}:`, error);
    throw error;
  }
}

/**
 * Reads and parses a whitelist CSV file
 */
export function importWhitelistCSV(filePath: string): CSVWhitelistRow[] {
  try {
    const content = readFileSync(filePath, "utf-8");
    return parseWhitelistCSV(content);
  } catch (error) {
    console.error(`❌ Error leyendo archivo ${filePath}:`, error);
    throw error;
  }
}

/**
 * Exports blacklist data to CSV file
 */
export function exportBlacklistCSV(
  filePath: string,
  data: Array<{ phone: string; name: string | null; reason: string | null }>,
): void {
  try {
    const header = "phone,name,reason\n";
    const rows = data
      .map((row) => {
        const name = row.name || "";
        const reason = row.reason || "";
        return `${row.phone},${name},${reason}`;
      })
      .join("\n");

    writeFileSync(filePath, header + rows, "utf-8");
    console.log(`✅ Blacklist exportado a ${filePath}`);
  } catch (error) {
    console.error(`❌ Error exportando a ${filePath}:`, error);
    throw error;
  }
}

/**
 * Exports whitelist data to CSV file
 */
export function exportWhitelistCSV(
  filePath: string,
  data: Array<{ phone: string; name: string }>,
): void {
  try {
    const header = "phone,name\n";
    const rows = data.map((row) => `${row.phone},${row.name}`).join("\n");

    writeFileSync(filePath, header + rows, "utf-8");
    console.log(`✅ Whitelist exportado a ${filePath}`);
  } catch (error) {
    console.error(`❌ Error exportando a ${filePath}:`, error);
    throw error;
  }
}

/**
 * Exports stats data to CSV file
 */
export function exportStatsCSV(
  filePath: string,
  data: Array<Record<string, any>>,
  headers: string[],
): void {
  try {
    const headerRow = headers.join(",") + "\n";
    const rows = data
      .map((row) => {
        return headers.map((header) => row[header] ?? "").join(",");
      })
      .join("\n");

    writeFileSync(filePath, headerRow + rows, "utf-8");
    console.log(`✅ Stats exportadas a ${filePath}`);
  } catch (error) {
    console.error(`❌ Error exportando stats a ${filePath}:`, error);
    throw error;
  }
}
