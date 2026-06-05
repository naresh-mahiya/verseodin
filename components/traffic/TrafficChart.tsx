"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import type { BotName } from "@/lib/types";
import type { DailyBotMatrix } from "@/lib/aggregateVisits";
import { BOT_COLORS } from "@/lib/botColors";

function formatDateLabel(dateStr: string): string {
  const [year, month, day] = dateStr.split("-").map(Number);
  const d = new Date(Date.UTC(year, month - 1, day));
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

interface PayloadEntry {
  dataKey?: string;
  value?: number;
  fill?: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: PayloadEntry[];
  label?: string;
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload?.length || !label) return null;

  const [year, month, day] = label.split("-").map(Number);
  const d = new Date(Date.UTC(year, month - 1, day));
  const date = d.toLocaleDateString("en-US", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

  const entries = payload
    .filter((p) => (p.value ?? 0) > 0)
    .sort((a, b) => (b.value ?? 0) - (a.value ?? 0));

  const total = entries.reduce((s, p) => s + (p.value ?? 0), 0);

  return (
    <div className="rounded border border-gray-200 bg-white p-3 shadow-md text-sm">
      <div className="mb-2 font-medium text-gray-900">{date}</div>
      {entries.map((p) => (
        <div key={p.dataKey} className="flex items-center gap-2 py-0.5">
          <span
            className="h-3 w-3 shrink-0 rounded-full"
            style={{ background: p.fill ?? "#ccc" }}
          />
          <span className="text-gray-700">{p.dataKey}</span>
          <span className="ml-auto font-mono text-gray-900">{p.value}</span>
        </div>
      ))}
      <div className="mt-2 border-t pt-2 font-bold text-gray-900">
        Total: {total.toLocaleString()}
      </div>
    </div>
  );
}

interface TrafficChartProps {
  chartData: Array<{ date: string } & Record<BotName, number>>;
  matrix: DailyBotMatrix;
  visibleBots: Set<BotName>;
  onToggleBot: (bot: BotName) => void;
}

export function TrafficChart({
  chartData,
  matrix,
  visibleBots,
  onToggleBot,
}: TrafficChartProps) {
  const allHidden = matrix.activeBots.every((b) => !visibleBots.has(b));

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4">
      {/* Legend */}
      <div className="mb-4 flex flex-wrap gap-2">
        {matrix.activeBots.map((bot) => {
          const active = visibleBots.has(bot);
          return (
            <button
              key={bot}
              type="button"
              onClick={() => onToggleBot(bot)}
              className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-opacity ${
                active
                  ? "border-gray-200 bg-white text-gray-700"
                  : "border-gray-100 bg-gray-50 text-gray-400 opacity-40"
              }`}
            >
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: BOT_COLORS[bot] }}
              />
              {bot}
            </button>
          );
        })}
      </div>

      {/* Chart */}
      {allHidden ? (
        <div
          className="flex items-center justify-center"
          style={{ minHeight: 380 }}
        >
          <p className="text-sm text-gray-500">
            All bots hidden. Click a legend item to show data.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto sm:overflow-visible">
          <div style={{ minWidth: 500 }}>
            <ResponsiveContainer width="100%" height={420}>
              <BarChart
                data={chartData}
                margin={{ top: 8, right: 16, bottom: 8, left: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="date"
                  tickFormatter={formatDateLabel}
                  interval={Math.floor(matrix.sortedDates.length / 12)}
                  tick={{ fontSize: 12, fill: "#6b7280" }}
                />
                <YAxis tick={{ fontSize: 12, fill: "#6b7280" }} />
                <Tooltip content={<CustomTooltip />} />
                {matrix.activeBots.map((bot) => (
                  <Bar
                    key={bot}
                    dataKey={bot}
                    stackId="a"
                    fill={BOT_COLORS[bot]}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
