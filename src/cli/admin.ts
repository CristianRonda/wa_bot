#!/usr/bin/env node
import "dotenv/config";
import {
  addToBlacklist,
  getAllBlacklist,
  removeFromBlacklist,
} from "../database/blacklist.service";
import { getDb } from "../database/db";
import {
  getAggregatedTokenStats,
  getDailyStats,
  getDateRange,
  getGeneralStats,
  getHourlyStats,
  getResponseTimeStats,
  getTokenStatsByPeriod,
  getUserMessageStats,
} from "../database/stats.service";
import {
  addToWhitelist,
  getAllWhitelist,
  removeFromWhitelist,
} from "../database/whitelist.service";
import {
  exportBlacklistCSV,
  exportStatsCSV,
  exportWhitelistCSV,
  importBlacklistCSV,
  importWhitelistCSV,
} from "../utils/csv-utils";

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
      await addBlacklist(args[1], args[2], args[3]);
      break;
    case "remove":
      await removeBlacklist(args[1]);
      break;
    case "import-blacklist":
      await importBlacklist(args[1]);
      break;
    case "export-blacklist":
      await exportBlacklist(args[1]);
      break;
    case "whitelist-add":
      await addWhitelist(args[1], args[2]);
      break;
    case "whitelist-remove":
      await removeWhitelist(args[1]);
      break;
    case "whitelist-list":
      await listWhitelist();
      break;
    case "import-whitelist":
      await importWhitelist(args[1]);
      break;
    case "export-whitelist":
      await exportWhitelist(args[1]);
      break;
    case "stats":
      await showStats(args);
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

Usage: yarn run admin <command> [options]

📋 BLACKLIST Commands:
  list                           Ver todos los números bloqueados
  add <phone> [name] [reason]    Agregar número a blacklist
  remove <phone>                 Eliminar número de blacklist
  import-blacklist <file.csv>    Importar blacklist desde CSV (phone,name[,reason])
  export-blacklist <file.csv>    Exportar blacklist a CSV

✅ WHITELIST Commands (QA Testing):
  whitelist-add <phone> <name>   Agregar número a whitelist
  whitelist-remove <phone>       Eliminar número de whitelist
  whitelist-list                 Ver todos los números en whitelist
  import-whitelist <file.csv>    Importar whitelist desde CSV (phone,name)
  export-whitelist <file.csv>    Exportar whitelist a CSV

👤 HUMAN TAKEOVER Commands:
  human <phone>                  Activar atención humana para un cliente
  release <phone>                Liberar a un cliente (IA retoma)

📊 STATS Commands:
  stats                          Ver estadísticas generales
  stats --filter=today           Estadísticas de hoy
  stats --filter=yesterday       Estadísticas de ayer
  stats --filter=week            Estadísticas de la semana
  stats --filter=month           Estadísticas del mes
  stats --filter=year            Estadísticas del año
  stats --from=YYYY-MM-DD --to=YYYY-MM-DD    Rango personalizado
  stats --export=file.csv        Exportar estadísticas a CSV (combinar con --filter)

🆘 HELP:
  help                           Mostrar esta ayuda

Examples:
  yarn run admin list
  yarn run admin add +5491155555555 "Juan Perez" "Spam"
  yarn run admin import-blacklist contacts.csv
  yarn run admin whitelist-add +5491155555555 "QA Tester"
  yarn run admin stats --filter=week
  yarn run admin stats --filter=month --export=stats-march.csv
  yarn run admin stats --from=2026-03-01 --to=2026-03-07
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
    const name = item.name ? ` - ${item.name}` : "";
    const reason = item.reason ? ` (${item.reason})` : "";
    console.log(`  ${item.phone}${name}${reason}`);
    console.log(`    Agregado: ${item.created_at}`);
  }
  console.log("");
}

async function addBlacklist(phone: string, name?: string, reason?: string) {
  if (!phone) {
    console.log("❌ Debes especificar un número");
    console.log("Usage: yarn run admin add <phone> [name] [reason]");
    process.exit(1);
  }

  addToBlacklist(phone, name, reason);
  console.log(`✅ Número agregado a blacklist: ${phone}`);
  if (name) console.log(`   Nombre: ${name}`);
  if (reason) console.log(`   Razón: ${reason}`);
}

async function removeBlacklist(phone: string) {
  if (!phone) {
    console.log("❌ Debes especificar un número");
    console.log("Usage: yarn run admin remove <phone>");
    process.exit(1);
  }

  const success = removeFromBlacklist(phone);
  if (success) {
    console.log(`✅ Número eliminado de blacklist: ${phone}`);
  } else {
    console.log(`⚠️ Número no encontrado en blacklist: ${phone}`);
  }
}

async function importBlacklist(filePath: string) {
  if (!filePath) {
    console.log("❌ Debes especificar un archivo CSV");
    console.log("Usage: yarn run admin import-blacklist <file.csv>");
    process.exit(1);
  }

  try {
    const rows = importBlacklistCSV(filePath);
    console.log(`\n📥 Importando ${rows.length} contactos...\n`);

    let imported = 0;
    for (const row of rows) {
      const success = addToBlacklist(row.phone, row.name, row.reason);
      if (success) {
        imported++;
        console.log(`✅ ${row.phone} - ${row.name}`);
      } else {
        console.log(`⚠️ Error importando ${row.phone}`);
      }
    }

    console.log(
      `\n✅ Importación completa: ${imported}/${rows.length} contactos agregados`,
    );
  } catch (error) {
    console.error("❌ Error durante la importación:", error);
    process.exit(1);
  }
}

async function exportBlacklist(filePath: string) {
  if (!filePath) {
    console.log("❌ Debes especificar un archivo CSV");
    console.log("Usage: yarn run admin export-blacklist <file.csv>");
    process.exit(1);
  }

  try {
    const list = getAllBlacklist();
    exportBlacklistCSV(filePath, list);
    console.log(`✅ ${list.length} contactos exportados a ${filePath}`);
  } catch (error) {
    console.error("❌ Error durante la exportación:", error);
    process.exit(1);
  }
}

async function addWhitelist(phone: string, name: string) {
  if (!phone || !name) {
    console.log("❌ Debes especificar número y nombre");
    console.log("Usage: yarn run admin whitelist-add <phone> <name>");
    process.exit(1);
  }

  addToWhitelist(phone, name);
  console.log(`✅ Número agregado a whitelist: ${phone} - ${name}`);
  console.log(
    `   ⚠️ Recuerda que QA_WHITELIST_ONLY=${process.env.QA_WHITELIST_ONLY || "false"}`,
  );
}

async function removeWhitelist(phone: string) {
  if (!phone) {
    console.log("❌ Debes especificar un número");
    console.log("Usage: yarn run admin whitelist-remove <phone>");
    process.exit(1);
  }

  const success = removeFromWhitelist(phone);
  if (success) {
    console.log(`✅ Número eliminado de whitelist: ${phone}`);
  } else {
    console.log(`⚠️ Número no encontrado en whitelist: ${phone}`);
  }
}

async function listWhitelist() {
  const list = getAllWhitelist();

  if (list.length === 0) {
    console.log("ℹ️ No hay números en whitelist");
    return;
  }

  console.log(`\n✅ Números en whitelist (${list.length}):\n`);
  console.log(
    `   QA_WHITELIST_ONLY=${process.env.QA_WHITELIST_ONLY || "false"}\n`,
  );

  for (const item of list) {
    console.log(`  ${item.phone} - ${item.name}`);
    console.log(`    Agregado: ${item.created_at}`);
  }
  console.log("");
}

async function importWhitelist(filePath: string) {
  if (!filePath) {
    console.log("❌ Debes especificar un archivo CSV");
    console.log("Usage: yarn run admin import-whitelist <file.csv>");
    process.exit(1);
  }

  try {
    const rows = importWhitelistCSV(filePath);
    console.log(`\n📥 Importando ${rows.length} contactos...\n`);

    let imported = 0;
    for (const row of rows) {
      const success = addToWhitelist(row.phone, row.name);
      if (success) {
        imported++;
        console.log(`✅ ${row.phone} - ${row.name}`);
      } else {
        console.log(`⚠️ Error importando ${row.phone}`);
      }
    }

    console.log(
      `\n✅ Importación completa: ${imported}/${rows.length} contactos agregados`,
    );
  } catch (error) {
    console.error("❌ Error durante la importación:", error);
    process.exit(1);
  }
}

async function exportWhitelist(filePath: string) {
  if (!filePath) {
    console.log("❌ Debes especificar un archivo CSV");
    console.log("Usage: yarn run admin export-whitelist <file.csv>");
    process.exit(1);
  }

  try {
    const list = getAllWhitelist();
    exportWhitelistCSV(filePath, list);
    console.log(`✅ ${list.length} contactos exportados a ${filePath}`);
  } catch (error) {
    console.error("❌ Error durante la exportación:", error);
    process.exit(1);
  }
}

async function humanTake(phone: string) {
  if (!phone) {
    console.log("❌ Debes especificar un número");
    console.log("Usage: yarn run admin human <phone>");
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
    console.log("Usage: yarn run admin release <phone>");
    process.exit(1);
  }

  const db = getDb();
  db.prepare(
    "UPDATE user_contexts SET human_taking = 0, human_taking_at = NULL WHERE chat_id = ?",
  ).run(phone);

  console.log(`✅ Cliente liberado: ${phone}`);
  console.log(`   La IA retomará la atención normalmente.`);
}

async function showStats(args: string[]) {
  // Parse arguments
  let filter: string | null = null;
  let exportFile: string | null = null;
  let fromDate: string | null = null;
  let toDate: string | null = null;

  for (const arg of args.slice(1)) {
    if (arg.startsWith("--filter=")) {
      filter = arg.split("=")[1];
    } else if (arg.startsWith("--export=")) {
      exportFile = arg.split("=")[1];
    } else if (arg.startsWith("--from=")) {
      fromDate = arg.split("=")[1];
    } else if (arg.startsWith("--to=")) {
      toDate = arg.split("=")[1];
    }
  }

  // Determine date range
  let dateRange;
  if (fromDate && toDate) {
    dateRange = { startDate: fromDate, endDate: toDate };
  } else if (filter) {
    const validFilters = ["today", "yesterday", "week", "month", "year", "all"];
    if (!validFilters.includes(filter)) {
      console.log(`❌ Filtro inválido. Opciones: ${validFilters.join(", ")}`);
      process.exit(1);
    }
    dateRange = getDateRange(filter as any);
  } else {
    // Default: show general stats
    const stats = getGeneralStats();
    displayGeneralStats(stats);
    return;
  }

  // Get detailed stats for date range
  const tokenStats = getAggregatedTokenStats(
    dateRange.startDate,
    dateRange.endDate,
  );
  const userStats = getUserMessageStats(
    dateRange.startDate,
    dateRange.endDate,
    20,
  );
  const hourlyStats = getHourlyStats(dateRange.startDate, dateRange.endDate);
  const dailyStats = getDailyStats(dateRange.startDate, dateRange.endDate);
  const responseTime = getResponseTimeStats(
    dateRange.startDate,
    dateRange.endDate,
  );

  displayDetailedStats(
    dateRange,
    tokenStats,
    userStats,
    hourlyStats,
    dailyStats,
    responseTime,
  );

  // Export if requested
  if (exportFile) {
    const tokensByDay = getTokenStatsByPeriod(
      dateRange.startDate,
      dateRange.endDate,
    );

    const exportData = tokensByDay.map((row) => ({
      period: row.period,
      totalTokens: row.totalTokens,
      inputTokens: row.inputTokens,
      outputTokens: row.outputTokens,
      totalCost: row.totalCost,
      messageCount: row.messageCount,
      uniqueChats: row.uniqueChats,
      avgTokensPerMessage: row.avgTokensPerMessage.toFixed(2),
    }));

    exportStatsCSV(exportFile, exportData, [
      "period",
      "totalTokens",
      "inputTokens",
      "outputTokens",
      "totalCost",
      "messageCount",
      "uniqueChats",
      "avgTokensPerMessage",
    ]);
  }
}

function displayGeneralStats(stats: any) {
  console.log(`
📊 Estadísticas Generales - Wa Muebles Bot

💰 COSTOS & TOKENS:
  💸 Costo total: $${stats.totalCost.toFixed(4)} USD
  🎯 Tokens totales: ${stats.totalTokens.toLocaleString()}
  📊 Promedio tokens/mensaje: ${stats.averageTokensPerMessage.toFixed(0)}
  💵 Promedio costo/mensaje: $${stats.averageCostPerMessage.toFixed(6)} USD

💬 MENSAJES:
  📨 Total de mensajes: ${stats.totalMessages}
  📅 Hoy: ${stats.messagesToday}
  📆 Ayer: ${stats.messagesYesterday}
  📈 Esta semana: ${stats.messagesThisWeek}
  📊 Este mes: ${stats.messagesThisMonth}
  📉 Este año: ${stats.messagesThisYear}

👥 USUARIOS:
  🆔 Usuarios únicos: ${stats.totalUsers}
  📵 En blacklist: ${stats.totalBlacklisted}
  ✅ En whitelist: ${stats.totalWhitelisted}
  🔧 QA Mode: ${process.env.QA_WHITELIST_ONLY || "false"}
`);
}

function displayDetailedStats(
  dateRange: any,
  tokenStats: any,
  userStats: any[],
  hourlyStats: any[],
  dailyStats: any[],
  responseTime: any,
) {
  console.log(`
📊 Estadísticas Detalladas
📅 Período: ${dateRange.startDate.split("T")[0]} a ${dateRange.endDate.split("T")[0]}

💰 TOKENS & COSTOS:
  🎯 Tokens totales: ${tokenStats.totalTokens.toLocaleString()}
  📥 Input tokens: ${tokenStats.inputTokens.toLocaleString()}
  📤 Output tokens: ${tokenStats.outputTokens.toLocaleString()}
  💸 Costo total: $${tokenStats.totalCost.toFixed(4)} USD
  💬 Mensajes: ${tokenStats.messageCount}
  👥 Chats únicos: ${tokenStats.uniqueChats}
  📊 Promedio tokens/mensaje: ${tokenStats.avgTokensPerMessage.toFixed(0)}

👥 TOP 10 USUARIOS MÁS ACTIVOS:
${userStats
  .slice(0, 10)
  .map(
    (user, i) =>
      `  ${i + 1}. ${user.chat_id.slice(-10)} - ${user.messageCount} mensajes (${user.totalTokens.toLocaleString()} tokens, $${user.totalCost.toFixed(4)})`,
  )
  .join("\n")}

⏰ HORAS PICO (top 5):
${hourlyStats
  .sort((a, b) => b.messageCount - a.messageCount)
  .slice(0, 5)
  .map((hour) => `  ${hour.hour}:00 - ${hour.messageCount} mensajes`)
  .join("\n")}

📅 DISTRIBUCIÓN POR DÍA:
${dailyStats.map((day) => `  ${day.dayName}: ${day.messageCount} mensajes`).join("\n")}

⚡ TIEMPOS DE RESPUESTA:
${
  responseTime
    ? `  📈 Promedio: ${responseTime.avgResponseTimeSeconds.toFixed(2)}s
  ⚡ Mínimo: ${responseTime.minResponseTimeSeconds.toFixed(2)}s
  🐌 Máximo: ${responseTime.maxResponseTimeSeconds.toFixed(2)}s
  📊 Pares analizados: ${responseTime.totalPairs}`
    : "  ℹ️ No hay datos de tiempos de respuesta"
}
`);
}

main().catch(console.error);
