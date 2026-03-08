#!/usr/bin/env node
import "dotenv/config";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import {
  getAppliedMigrations,
  getPendingMigrations,
} from "../database/migrate";

function main() {
  const migrationsDir = join(__dirname, "../database/migrations");
  const allFiles = readdirSync(migrationsDir).filter((f) => f.endsWith(".sql"));

  console.log(`
📊 Estado de Migraciones - JR Muebles Agente

Total de migraciones: ${allFiles.length}
  `);

  const applied = getAppliedMigrations();
  const pending = getPendingMigrations();

  console.log("✅ Aplicadas:");
  if (applied.length === 0) {
    console.log("   (ninguna)");
  } else {
    for (const m of applied) {
      console.log(`   - ${m}`);
    }
  }

  console.log("\n⏳ Pendientes:");
  if (pending.length === 0) {
    console.log("   (ninguna - base de datos actualizada)");
  } else {
    for (const m of pending) {
      console.log(`   - ${m.name}`);
    }
  }

  console.log("");
}

main();
