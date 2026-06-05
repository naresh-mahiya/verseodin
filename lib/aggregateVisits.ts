import type { AiVisit, BotName } from "@/lib/types";
import { BOT_UA_SUBSTRINGS, BOT_NAMES } from "@/lib/types";

export interface DailyBotMatrix {
  byDate: Map<string, Record<BotName, number>>;
  sortedDates: string[];
  botTotals: Record<BotName, number>;
  pageTotals: Map<string, number>;
  grandTotal: number;
  uniquePages: number;
  activeBots: BotName[];
}

export function classifyUA(ua: string): BotName | null {
  for (const [botName, substrings] of Object.entries(BOT_UA_SUBSTRINGS)) {
    for (const substring of substrings) {
      if (ua.includes(substring)) return botName as BotName;
    }
  }
  return null;
}

export function aggregateVisits(visits: AiVisit[]): DailyBotMatrix {
  const byDate = new Map<string, Record<BotName, number>>();
  const botTotals = {} as Record<BotName, number>;
  const pageTotals = new Map<string, number>();
  let grandTotal = 0;

  for (const bot of BOT_NAMES) botTotals[bot] = 0;

  for (const visit of visits) {
    const bot = classifyUA(visit.user_agent);
    if (!bot) continue;

    const date = visit.timestamp.slice(0, 10);

    if (!byDate.has(date)) {
      const row = {} as Record<BotName, number>;
      for (const b of BOT_NAMES) row[b] = 0;
      byDate.set(date, row);
    }

    byDate.get(date)![bot]++;
    botTotals[bot]++;
    pageTotals.set(visit.page_path, (pageTotals.get(visit.page_path) ?? 0) + 1);
    grandTotal++;
  }

  const sortedDates = [...byDate.keys()].sort();
  const activeBots = (BOT_NAMES as BotName[])
    .filter((b) => botTotals[b] > 0)
    .sort((a, b) => botTotals[b] - botTotals[a]);

  return {
    byDate,
    sortedDates,
    botTotals,
    pageTotals,
    grandTotal,
    uniquePages: pageTotals.size,
    activeBots,
  };
}

export function toChartData(
  matrix: DailyBotMatrix,
  visibleBots: Set<BotName>,
): Array<{ date: string } & Record<BotName, number>> {
  return matrix.sortedDates.map((date) => {
    const row = matrix.byDate.get(date)!;
    const entry: Record<string, number | string> = { date };
    for (const bot of matrix.activeBots) {
      entry[bot] = visibleBots.has(bot) ? row[bot] : 0;
    }
    return entry as { date: string } & Record<BotName, number>;
  });
}
