import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { getDb } from "./db";

const MIGRATIONS_DIR = join(__dirname, "migrations");

export interface Migration {
  name: string;
  sql: string;
}

function getMigrationFiles(): Migration[] {
  if (!existsSync(MIGRATIONS_DIR)) {
    return [];
  }

  const files = readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  return files.map((file) => ({
    name: file.replace(".sql", ""),
    sql: readFileSync(join(MIGRATIONS_DIR, file), "utf-8"),
  }));
}

function columnExists(
  db: ReturnType<typeof getDb>,
  table: string,
  column: string,
): boolean {
  const info = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{
    name: string;
  }>;
  return info.some((col) => col.name === column);
}

function runHumanTakingMigration(db: ReturnType<typeof getDb>): void {
  if (!columnExists(db, "user_contexts", "human_taking")) {
    db.exec(
      "ALTER TABLE user_contexts ADD COLUMN human_taking INTEGER DEFAULT 0",
    );
  }
  if (!columnExists(db, "user_contexts", "human_taking_at")) {
    db.exec("ALTER TABLE user_contexts ADD COLUMN human_taking_at DATETIME");
  }
}

export function runMigrations(): void {
  const db = getDb();

  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      executed_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Run specific migrations that need special handling
  const appliedMigrations = db
    .prepare("SELECT name FROM schema_migrations")
    .all() as { name: string }[];
  const appliedNames = new Set(appliedMigrations.map((m) => m.name));

  // Human taking migration (001)
  if (!appliedNames.has("001_human_taking")) {
    console.log("📦 Ejecutando migración: 001_human_taking");
    try {
      runHumanTakingMigration(db);
      db.prepare("INSERT INTO schema_migrations (name) VALUES (?)").run(
        "001_human_taking",
      );
      console.log("✅ Migración aplicada: 001_human_taking");
    } catch (error) {
      console.error("❌ Error en migración 001_human_taking:", error);
      throw error;
    }
  }

  // Run other migrations from SQL files
  const migrations = getMigrationFiles().filter(
    (m) => m.name !== "001_human_taking",
  );

  let migrated = 0;
  for (const migration of migrations) {
    if (!appliedNames.has(migration.name)) {
      console.log(`📦 Ejecutando migración: ${migration.name}`);
      try {
        db.exec(migration.sql);
        db.prepare("INSERT INTO schema_migrations (name) VALUES (?)").run(
          migration.name,
        );
        migrated++;
        console.log(`✅ Migración aplicada: ${migration.name}`);
      } catch (error) {
        console.error(`❌ Error en migración ${migration.name}:`, error);
        throw error;
      }
    }
  }

  console.log("ℹ️ Base de datos actualizada\n");
}

export function getAppliedMigrations(): string[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT name FROM schema_migrations ORDER BY name")
    .all() as { name: string }[];
  return rows.map((r) => r.name);
}

export function getPendingMigrations(): Migration[] {
  const applied = getAppliedMigrations();
  const appliedSet = new Set(applied);
  return getMigrationFiles().filter((m) => !appliedSet.has(m.name));
}
