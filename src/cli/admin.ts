#!/usr/bin/env node
import "dotenv/config";
import {
  addToBlacklist,
  getAllBlacklist,
  removeFromBlacklist,
} from "../database/blacklist.service";

import { getDb } from "../database/db";

async function main() {
  const args = process.argv.slice(2);
  const command = args[0];

  if (!command) {
    showHelp();
    process.exit(0);
  }

  switch (command) {
    case "list":
      await listBlacklist();
      break;
    case "add":
      await addBlacklist(args[1]);
      break;
    case "remove":
      await removeBlacklist(args[1]);
      break;
    case "stats":
      await showStats();
      break;
    case "human":
      await humanTake(args[1]);
      break;
    case "release":
      await releaseHuman(args[1]);
      break;
    case "help":
      showHelp();
      break;
    default:
      console.log(`❌ Comando desconocido: ${command}`);
      showHelp();
      process.exit(1);
  }
}

function showHelp() {
  console.log(`
🤖 Admin CLI - Wa Muebles Bot

Usage: yarn admin <command> [options]

Commands:
  list               Ver todos los números bloqueados
  add <phone>        Agregar número a blacklist
  remove <phone>     Eliminar número de blacklist
  human <phone>      Activar atención humana para un cliente
  release <phone>    Liberar a un cliente (IA retoma)
  stats              Ver estadísticas del bot
  help               Mostrar esta ayuda

Examples:
  yarn admin list
  yarn admin add +5491155555555
  yarn admin remove +5491155555555
  yarn admin human +5491155555555
  yarn admin release +5491155555555
  yarn admin stats
`);
}

async function listBlacklist() {
  const list = getAllBlacklist();

  if (list.length === 0) {
    console.log("ℹ️ No hay números en blacklist");
    return;
  }

  console.log(`\n📋 Números bloqueados (${list.length}):\n`);
  for (const item of list) {
    console.log(`  - ${item.phone} (${item.created_at})`);
  }
  console.log("");
}

async function addBlacklist(phone: string) {
  if (!phone) {
    console.log("❌ Debes especificar un número");
    console.log("Usage: yarn admin add <phone>");
    process.exit(1);
  }

  addToBlacklist(phone);
  console.log(`✅ Número agregado a blacklist: ${phone}`);
}

async function removeBlacklist(phone: string) {
  if (!phone) {
    console.log("❌ Debes especificar un número");
    console.log("Usage: yarn admin remove <phone>");
    process.exit(1);
  }

  removeFromBlacklist(phone);
  console.log(`✅ Número eliminado de blacklist: ${phone}`);
}

async function humanTake(phone: string) {
  if (!phone) {
    console.log("❌ Debes especificar un número");
    console.log("Usage: yarn admin human <phone>");
    process.exit(1);
  }

  const db = getDb();
  const contextExists = db
    .prepare("SELECT 1 FROM user_contexts WHERE chat_id = ?")
    .get(phone);

  if (!contextExists) {
    db.prepare(
      "INSERT INTO user_contexts (chat_id, summary, human_taking, human_taking_at) VALUES (?, NULL, 1, datetime('now'))",
    ).run(phone);
  } else {
    db.prepare(
      "UPDATE user_contexts SET human_taking = 1, human_taking_at = datetime('now') WHERE chat_id = ?",
    ).run(phone);
  }

  console.log(`✅ Atención humana activada para: ${phone}`);
  console.log(
    `   La IA no responderá a este cliente hasta que se libere o pasen 4 días.`,
  );
}

async function releaseHuman(phone: string) {
  if (!phone) {
    console.log("❌ Debes especificar un número");
    console.log("Usage: yarn admin release <phone>");
    process.exit(1);
  }

  const db = getDb();
  db.prepare(
    "UPDATE user_contexts SET human_taking = 0, human_taking_at = NULL WHERE chat_id = ?",
  ).run(phone);

  console.log(`✅ Cliente liberado: ${phone}`);
  console.log(`   La IA retomará la atención normalmente.`);
}

async function showStats() {
  const db = getDb();

  const totalBlacklist = db
    .prepare("SELECT COUNT(*) as count FROM blacklist")
    .get() as { count: number };
  const totalUsers = db
    .prepare("SELECT COUNT(*) as count FROM user_contexts")
    .get() as { count: number };
  const totalMessages = db
    .prepare("SELECT COUNT(*) as count FROM chat_messages")
    .get() as { count: number };
  const messagesToday = db
    .prepare(`
    SELECT COUNT(*) as count FROM chat_messages 
    WHERE date(created_at) = date('now')
  `)
    .get() as { count: number };

  console.log(`
📊 Estadísticas del Bot - Wa Muebles

  📵 Números bloqueados: ${totalBlacklist.count}
  👥 Usuarios únicos: ${totalUsers.count}
  💬 Mensajes totales: ${totalMessages.count}
  📅 Mensajes hoy: ${messagesToday.count}
`);
}

main().catch(console.error);
