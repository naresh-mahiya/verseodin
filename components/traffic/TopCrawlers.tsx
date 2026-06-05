import type { BotName } from "@/lib/types";
import { BOT_COLORS, BOT_DISPLAY_NAMES } from "@/lib/botColors";

interface TopCrawlersProps {
  activeBots: BotName[];
  botTotals: Record<BotName, number>;
}

export function TopCrawlers({ activeBots, botTotals }: TopCrawlersProps) {
  const topCrawlers = activeBots.slice(0, 8).map((bot) => ({ bot, count: botTotals[bot] }));
  const maxCount = topCrawlers[0]?.count ?? 1;

  return (
    <div className="flex-1 rounded-lg border border-gray-200 bg-white">
      <div className="border-b border-gray-100 px-4 py-3">
        <h2 className="text-sm font-semibold text-gray-900">Top Crawlers</h2>
      </div>
      <div>
        {topCrawlers.map(({ bot, count }) => {
          const { display, parent } = BOT_DISPLAY_NAMES[bot];
          return (
            <div
              key={bot}
              className="relative flex items-center gap-3 overflow-hidden border-b border-gray-50 px-3 py-2 last:border-0"
            >
              <div
                className="absolute inset-y-0 left-0"
                style={{
                  width: `${(count / maxCount) * 100}%`,
                  backgroundColor: BOT_COLORS[bot] + "18",
                }}
              />
              <div
                className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                style={{ backgroundColor: BOT_COLORS[bot] }}
              >
                {bot[0].toUpperCase()}
              </div>
              <span className="relative flex-1 truncate text-sm text-gray-700">
                {display}{" "}
                <span className="text-gray-400">({parent})</span>
              </span>
              <span className="relative shrink-0 tabular-nums text-sm text-gray-600">
                {count.toLocaleString()}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
