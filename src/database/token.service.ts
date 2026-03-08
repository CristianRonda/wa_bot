import { readFileSync } from "node:fs";
import { join } from "node:path";
import { type TokenUsageRow, getDb } from "./db";

interface PricingData {
  models: {
    [modelName: string]: {
      input_per_1m_tokens: number;
      output_per_1m_tokens: number;
      currency: string;
      last_updated: string;
    };
  };
}

let pricingCache: PricingData | null = null;

function loadPricing(): PricingData {
  if (pricingCache) return pricingCache;

  try {
    const pricingPath = join(__dirname, "..", "config", "pricing.json");
    const data = readFileSync(pricingPath, "utf-8");
    pricingCache = JSON.parse(data);
    return pricingCache!;
  } catch (error) {
    console.warn(
      "⚠️ No se pudo cargar pricing.json, usando valores por defecto",
    );
    return {
      models: {
        "llama-3.3-70b-versatile": {
          input_per_1m_tokens: 0.59,
          output_per_1m_tokens: 0.79,
          currency: "USD",
          last_updated: new Date().toISOString(),
        },
      },
    };
  }
}

/**
 * Calculates the cost in USD for the given token usage
 */
export function calculateCost(
  model: string,
  inputTokens: number,
  outputTokens: number,
): number {
  const pricing = loadPricing();
  const modelPricing = pricing.models[model];

  if (!modelPricing) {
    console.warn(`⚠️ No se encontró pricing para modelo ${model}, costo = 0`);
    return 0;
  }

  const inputCost =
    (inputTokens / 1_000_000) * modelPricing.input_per_1m_tokens;
  const outputCost =
    (outputTokens / 1_000_000) * modelPricing.output_per_1m_tokens;

  return inputCost + outputCost;
}

/**
 * Saves token usage to the database
 */
export function saveTokenUsage(
  chatId: string,
  model: string,
  inputTokens: number,
  outputTokens: number,
  messageId?: number,
): boolean {
  const db = getDb();
  try {
    const totalTokens = inputTokens + outputTokens;
    const costUsd = calculateCost(model, inputTokens, outputTokens);

    const stmt = db.prepare(`
      INSERT INTO token_usage (chat_id, message_id, input_tokens, output_tokens, total_tokens, cost_usd, model)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      chatId,
      messageId ?? null,
      inputTokens,
      outputTokens,
      totalTokens,
      costUsd,
      model,
    );
    return true;
  } catch (error) {
    console.error("❌ Error guardando token usage:", error);
    return false;
  }
}

/**
 * Gets token usage for a specific chat
 */
export function getTokenUsageByChat(chatId: string): TokenUsageRow[] {
  const db = getDb();
  const stmt = db.prepare(`
    SELECT * FROM token_usage
    WHERE chat_id = ?
    ORDER BY created_at DESC
  `);
  return stmt.all(chatId) as TokenUsageRow[];
}

/**
 * Gets total token usage and cost for a chat
 */
export function getTotalUsageByChat(chatId: string): {
  totalTokens: number;
  totalCost: number;
  inputTokens: number;
  outputTokens: number;
  messageCount: number;
} {
  const db = getDb();
  const stmt = db.prepare(`
    SELECT
      COALESCE(SUM(total_tokens), 0) as totalTokens,
      COALESCE(SUM(cost_usd), 0) as totalCost,
      COALESCE(SUM(input_tokens), 0) as inputTokens,
      COALESCE(SUM(output_tokens), 0) as outputTokens,
      COUNT(*) as messageCount
    FROM token_usage
    WHERE chat_id = ?
  `);

  return stmt.get(chatId) as any;
}

/**
 * Gets token usage within a date range
 */
export function getTokenUsageByDateRange(
  startDate: string,
  endDate: string,
): TokenUsageRow[] {
  const db = getDb();
  const stmt = db.prepare(`
    SELECT * FROM token_usage
    WHERE created_at BETWEEN ? AND ?
    ORDER BY created_at DESC
  `);
  return stmt.all(startDate, endDate) as TokenUsageRow[];
}

/**
 * Gets aggregated stats by date range
 */
export function getAggregatedStatsByDateRange(
  startDate: string,
  endDate: string,
): {
  totalTokens: number;
  totalCost: number;
  inputTokens: number;
  outputTokens: number;
  messageCount: number;
  uniqueChats: number;
} {
  const db = getDb();
  const stmt = db.prepare(`
    SELECT
      COALESCE(SUM(total_tokens), 0) as totalTokens,
      COALESCE(SUM(cost_usd), 0) as totalCost,
      COALESCE(SUM(input_tokens), 0) as inputTokens,
      COALESCE(SUM(output_tokens), 0) as outputTokens,
      COUNT(*) as messageCount,
      COUNT(DISTINCT chat_id) as uniqueChats
    FROM token_usage
    WHERE created_at BETWEEN ? AND ?
  `);

  return stmt.get(startDate, endDate) as any;
}

/**
 * Gets token usage grouped by chat for a date range
 */
export function getTokenUsageByChats(
  startDate: string,
  endDate: string,
  limit = 50,
): Array<{
  chat_id: string;
  totalTokens: number;
  totalCost: number;
  messageCount: number;
}> {
  const db = getDb();
  const stmt = db.prepare(`
    SELECT
      chat_id,
      SUM(total_tokens) as totalTokens,
      SUM(cost_usd) as totalCost,
      COUNT(*) as messageCount
    FROM token_usage
    WHERE created_at BETWEEN ? AND ?
    GROUP BY chat_id
    ORDER BY totalTokens DESC
    LIMIT ?
  `);

  return stmt.all(startDate, endDate, limit) as any[];
}

/**
 * Gets all token usage records
 */
export function getAllTokenUsage(): TokenUsageRow[] {
  const db = getDb();
  const stmt = db.prepare(`
    SELECT * FROM token_usage
    ORDER BY created_at DESC
  `);
  return stmt.all() as TokenUsageRow[];
}
