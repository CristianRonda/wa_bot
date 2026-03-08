import { readFileSync } from "node:fs";
import { join } from "node:path";
import Database from "better-sqlite3";
import { runMigrations } from "./migrate";

const DB_PATH = join(process.cwd(), "wa_muebles.db");
const SCHEMA_PATH = join(__dirname, "schema.sql");

let db: Database | undefined;
let initialized = false;

export function getDb(): Database {
  if (!db) {
    db = new Database(DB_PATH);
    db.exec("PRAGMA journal_mode = WAL");
    db.exec("PRAGMA foreign_keys = ON");
    initializeSchema();
  }
  return db;
}

function initializeSchema() {
  if (initialized) return;

  const schema = readFileSync(SCHEMA_PATH, "utf-8");
  db?.exec(schema);

  console.log("🔄 Verificando migraciones...");
  runMigrations();

  initialized = true;
}

export function closeDb() {
  if (db) {
    db.close();
    db = undefined;
  }
}

export interface BlacklistRow {
  phone: string;
  name: string | null;
  reason: string | null;
  created_at: string;
}

export interface UserContextRow {
  chat_id: string;
  summary: string | null;
  updated_at: string;
}

export interface ChatMessageRow {
  id: number;
  chat_id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
}

export interface AuthSessionRow {
  id: number;
  session_data: Uint8Array;
  updated_at: string;
}

export interface TokenUsageRow {
  id: number;
  chat_id: string;
  message_id: number | null;
  input_tokens: number;
  output_tokens: number;
  total_tokens: number;
  cost_usd: number;
  model: string;
  created_at: string;
}

export interface WhitelistRow {
  phone: string;
  name: string;
  created_at: string;
}
