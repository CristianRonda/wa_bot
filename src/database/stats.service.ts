import { getDb } from "./db";

export interface DateRange {
  startDate: string;
  endDate: string;
}

export interface GeneralStats {
  totalMessages: number;
  totalUsers: number;
  totalBlacklisted: number;
  totalWhitelisted: number;
  totalTokens: number;
  totalCost: number;
  messagesThisWeek: number;
  messagesThisMonth: number;
  messagesThisYear: number;
  messagesYesterday: number;
  messagesToday: number;
  averageTokensPerMessage: number;
  averageCostPerMessage: number;
}

export interface TokenStatsRow {
  period: string;
  totalTokens: number;
  inputTokens: number;
  outputTokens: number;
  totalCost: number;
  messageCount: number;
  uniqueChats: number;
  avgTokensPerMessage: number;
}

export interface UserMessageStats {
  chat_id: string;
  messageCount: number;
  firstMessage: string;
  lastMessage: string;
  totalTokens: number;
  totalCost: number;
}

export interface HourlyStats {
  hour: number;
  messageCount: number;
}

export interface DailyStats {
  dayOfWeek: number; // 0 = Sunday, 6 = Saturday
  dayName: string;
  messageCount: number;
}

export interface ResponseTimeStats {
  avgResponseTimeSeconds: number;
  minResponseTimeSeconds: number;
  maxResponseTimeSeconds: number;
  totalPairs: number;
}

/**
 * Gets date range for common filters
 */
export function getDateRange(
  filter: "today" | "yesterday" | "week" | "month" | "year" | "all",
): DateRange {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  switch (filter) {
    case "today": {
      return {
        startDate: today.toISOString(),
        endDate: new Date(today.getTime() + 24 * 60 * 60 * 1000).toISOString(),
      };
    }
    case "yesterday": {
      const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
      return {
        startDate: yesterday.toISOString(),
        endDate: today.toISOString(),
      };
    }
    case "week": {
      const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
      return {
        startDate: weekAgo.toISOString(),
        endDate: new Date().toISOString(),
      };
    }
    case "month": {
      const monthAgo = new Date(
        today.getFullYear(),
        today.getMonth() - 1,
        today.getDate(),
      );
      return {
        startDate: monthAgo.toISOString(),
        endDate: new Date().toISOString(),
      };
    }
    case "year": {
      const yearAgo = new Date(
        today.getFullYear() - 1,
        today.getMonth(),
        today.getDate(),
      );
      return {
        startDate: yearAgo.toISOString(),
        endDate: new Date().toISOString(),
      };
    }
    case "all": {
      return {
        startDate: "1970-01-01T00:00:00.000Z",
        endDate: new Date().toISOString(),
      };
    }
  }
}

/**
 * Gets general stats overview
 */
export function getGeneralStats(): GeneralStats {
  const db = getDb();

  // Total messages
  const totalMessages = db
    .prepare("SELECT COUNT(*) as count FROM chat_messages")
    .get() as { count: number };

  // Total users
  const totalUsers = db
    .prepare("SELECT COUNT(DISTINCT chat_id) as count FROM chat_messages")
    .get() as { count: number };

  // Total blacklisted
  const totalBlacklisted = db
    .prepare("SELECT COUNT(*) as count FROM blacklist")
    .get() as { count: number };

  // Total whitelisted
  const totalWhitelisted = db
    .prepare("SELECT COUNT(*) as count FROM whitelist")
    .get() as { count: number };

  // Token stats
  const tokenStats = db
    .prepare(
      "SELECT COALESCE(SUM(total_tokens), 0) as totalTokens, COALESCE(SUM(cost_usd), 0) as totalCost, COUNT(*) as count FROM token_usage",
    )
    .get() as { totalTokens: number; totalCost: number; count: number };

  // Messages today
  const todayRange = getDateRange("today");
  const messagesToday = db
    .prepare(
      "SELECT COUNT(*) as count FROM chat_messages WHERE created_at BETWEEN ? AND ?",
    )
    .get(todayRange.startDate, todayRange.endDate) as { count: number };

  // Messages yesterday
  const yesterdayRange = getDateRange("yesterday");
  const messagesYesterday = db
    .prepare(
      "SELECT COUNT(*) as count FROM chat_messages WHERE created_at BETWEEN ? AND ?",
    )
    .get(yesterdayRange.startDate, yesterdayRange.endDate) as {
    count: number;
  };

  // Messages this week
  const weekRange = getDateRange("week");
  const messagesThisWeek = db
    .prepare(
      "SELECT COUNT(*) as count FROM chat_messages WHERE created_at BETWEEN ? AND ?",
    )
    .get(weekRange.startDate, weekRange.endDate) as { count: number };

  // Messages this month
  const monthRange = getDateRange("month");
  const messagesThisMonth = db
    .prepare(
      "SELECT COUNT(*) as count FROM chat_messages WHERE created_at BETWEEN ? AND ?",
    )
    .get(monthRange.startDate, monthRange.endDate) as { count: number };

  // Messages this year
  const yearRange = getDateRange("year");
  const messagesThisYear = db
    .prepare(
      "SELECT COUNT(*) as count FROM chat_messages WHERE created_at BETWEEN ? AND ?",
    )
    .get(yearRange.startDate, yearRange.endDate) as { count: number };

  return {
    totalMessages: totalMessages.count,
    totalUsers: totalUsers.count,
    totalBlacklisted: totalBlacklisted.count,
    totalWhitelisted: totalWhitelisted.count,
    totalTokens: tokenStats.totalTokens,
    totalCost: tokenStats.totalCost,
    messagesToday: messagesToday.count,
    messagesYesterday: messagesYesterday.count,
    messagesThisWeek: messagesThisWeek.count,
    messagesThisMonth: messagesThisMonth.count,
    messagesThisYear: messagesThisYear.count,
    averageTokensPerMessage:
      tokenStats.count > 0 ? tokenStats.totalTokens / tokenStats.count : 0,
    averageCostPerMessage:
      tokenStats.count > 0 ? tokenStats.totalCost / tokenStats.count : 0,
  };
}

/**
 * Gets token stats by date range, grouped by day
 */
export function getTokenStatsByPeriod(
  startDate: string,
  endDate: string,
): TokenStatsRow[] {
  const db = getDb();

  const stmt = db.prepare(`
    SELECT
      DATE(created_at) as period,
      SUM(total_tokens) as totalTokens,
      SUM(input_tokens) as inputTokens,
      SUM(output_tokens) as outputTokens,
      SUM(cost_usd) as totalCost,
      COUNT(*) as messageCount,
      COUNT(DISTINCT chat_id) as uniqueChats
    FROM token_usage
    WHERE created_at BETWEEN ? AND ?
    GROUP BY DATE(created_at)
    ORDER BY period DESC
  `);

  const rows = stmt.all(startDate, endDate) as any[];

  return rows.map((row) => ({
    period: row.period,
    totalTokens: row.totalTokens || 0,
    inputTokens: row.inputTokens || 0,
    outputTokens: row.outputTokens || 0,
    totalCost: row.totalCost || 0,
    messageCount: row.messageCount || 0,
    uniqueChats: row.uniqueChats || 0,
    avgTokensPerMessage:
      row.messageCount > 0 ? row.totalTokens / row.messageCount : 0,
  }));
}

/**
 * Gets aggregated token stats for a date range
 */
export function getAggregatedTokenStats(
  startDate: string,
  endDate: string,
): TokenStatsRow {
  const db = getDb();

  const stmt = db.prepare(`
    SELECT
      SUM(total_tokens) as totalTokens,
      SUM(input_tokens) as inputTokens,
      SUM(output_tokens) as outputTokens,
      SUM(cost_usd) as totalCost,
      COUNT(*) as messageCount,
      COUNT(DISTINCT chat_id) as uniqueChats
    FROM token_usage
    WHERE created_at BETWEEN ? AND ?
  `);

  const row = stmt.get(startDate, endDate) as any;

  return {
    period: `${startDate} to ${endDate}`,
    totalTokens: row.totalTokens || 0,
    inputTokens: row.inputTokens || 0,
    outputTokens: row.outputTokens || 0,
    totalCost: row.totalCost || 0,
    messageCount: row.messageCount || 0,
    uniqueChats: row.uniqueChats || 0,
    avgTokensPerMessage:
      row.messageCount > 0 ? row.totalTokens / row.messageCount : 0,
  };
}

/**
 * Gets message stats by user (top users)
 */
export function getUserMessageStats(
  startDate: string,
  endDate: string,
  limit = 50,
): UserMessageStats[] {
  const db = getDb();

  const stmt = db.prepare(`
    SELECT
      cm.chat_id,
      COUNT(cm.id) as messageCount,
      MIN(cm.created_at) as firstMessage,
      MAX(cm.created_at) as lastMessage,
      COALESCE(SUM(tu.total_tokens), 0) as totalTokens,
      COALESCE(SUM(tu.cost_usd), 0) as totalCost
    FROM chat_messages cm
    LEFT JOIN token_usage tu ON cm.chat_id = tu.chat_id
    WHERE cm.created_at BETWEEN ? AND ?
    GROUP BY cm.chat_id
    ORDER BY messageCount DESC
    LIMIT ?
  `);

  return stmt.all(startDate, endDate, limit) as UserMessageStats[];
}

/**
 * Gets hourly distribution of messages (peak hours)
 */
export function getHourlyStats(
  startDate: string,
  endDate: string,
): HourlyStats[] {
  const db = getDb();

  const stmt = db.prepare(`
    SELECT
      CAST(strftime('%H', created_at) AS INTEGER) as hour,
      COUNT(*) as messageCount
    FROM chat_messages
    WHERE created_at BETWEEN ? AND ?
    GROUP BY hour
    ORDER BY hour
  `);

  return stmt.all(startDate, endDate) as HourlyStats[];
}

/**
 * Gets daily distribution of messages (day of week)
 */
export function getDailyStats(
  startDate: string,
  endDate: string,
): DailyStats[] {
  const db = getDb();

  const stmt = db.prepare(`
    SELECT
      CAST(strftime('%w', created_at) AS INTEGER) as dayOfWeek,
      COUNT(*) as messageCount
    FROM chat_messages
    WHERE created_at BETWEEN ? AND ?
    GROUP BY dayOfWeek
    ORDER BY dayOfWeek
  `);

  const rows = stmt.all(startDate, endDate) as Array<{
    dayOfWeek: number;
    messageCount: number;
  }>;

  const dayNames = [
    "Domingo",
    "Lunes",
    "Martes",
    "Miércoles",
    "Jueves",
    "Viernes",
    "Sábado",
  ];

  return rows.map((row) => ({
    dayOfWeek: row.dayOfWeek,
    dayName: dayNames[row.dayOfWeek],
    messageCount: row.messageCount,
  }));
}

/**
 * Calculates average response time (time between user message and bot response)
 */
export function getResponseTimeStats(
  startDate: string,
  endDate: string,
): ResponseTimeStats | null {
  const db = getDb();

  // Get pairs of user->assistant messages
  const stmt = db.prepare(`
    SELECT
      user_msg.created_at as user_time,
      assistant_msg.created_at as assistant_time
    FROM chat_messages user_msg
    JOIN chat_messages assistant_msg
      ON user_msg.chat_id = assistant_msg.chat_id
      AND user_msg.role = 'user'
      AND assistant_msg.role = 'assistant'
      AND assistant_msg.id > user_msg.id
    WHERE user_msg.created_at BETWEEN ? AND ?
    ORDER BY user_msg.created_at, assistant_msg.created_at
  `);

  const pairs = stmt.all(startDate, endDate) as Array<{
    user_time: string;
    assistant_time: string;
  }>;

  if (pairs.length === 0) {
    return null;
  }

  const responseTimes = pairs.map((pair) => {
    const userTime = new Date(pair.user_time).getTime();
    const assistantTime = new Date(pair.assistant_time).getTime();
    return (assistantTime - userTime) / 1000; // seconds
  });

  return {
    avgResponseTimeSeconds:
      responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length,
    minResponseTimeSeconds: Math.min(...responseTimes),
    maxResponseTimeSeconds: Math.max(...responseTimes),
    totalPairs: pairs.length,
  };
}
