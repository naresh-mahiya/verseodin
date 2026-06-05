"use client";

import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import type { AiVisit, BotName } from "@/lib/types";
import { aggregateVisits, toChartData } from "@/lib/aggregateVisits";
import type { DailyBotMatrix } from "@/lib/aggregateVisits";
import { TrafficChart } from "@/components/traffic/TrafficChart";
import { TopPages } from "@/components/traffic/TopPages";
import { TopCrawlers } from "@/components/traffic/TopCrawlers";
import { SkeletonChart } from "@/components/traffic/SkeletonChart";
import { SkeletonRows } from "@/components/traffic/SkeletonRows";

export default function TrafficPage() {
  const [loadState, setLoadState] = useState<"loading" | "loaded" | "error">("loading");
  const matrixRef = useRef<DailyBotMatrix | null>(null);
  const [visibleBots, setVisibleBots] = useState<Set<BotName>>(new Set());

  const load = useCallback(async () => {
    setLoadState("loading");
    try {
      const res = await fetch("/visits.json");
      if (!res.ok) throw new Error("fetch failed");
      const visits: AiVisit[] = await res.json();

      const t0 = performance.now();
      const matrix = aggregateVisits(visits);
      console.log(`Aggregation took ${(performance.now() - t0).toFixed(1)}ms`);

      matrixRef.current = matrix;
      setVisibleBots(new Set(matrix.activeBots));
      setLoadState("loaded");
    } catch {
      setLoadState("error");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const toggleBot = useCallback((bot: BotName) => {
    setVisibleBots((prev) => {
      const next = new Set(prev);
      if (next.has(bot)) next.delete(bot);
      else next.add(bot);
      return next;
    });
  }, []);

  // O(numDays × numBots) — runs on every legend toggle, never on raw data
  const chartData = useMemo(() => {
    if (!matrixRef.current) return [];
    return toChartData(matrixRef.current, visibleBots);
  }, [visibleBots]);

  // ── Error state ──────────────────────────────────────────────────────────
  if (loadState === "error") {
    return (
      <main className="mx-auto max-w-[1280px] px-4 py-16">
        <h1 className="text-2xl font-bold text-gray-900">AI Traffic</h1>
        <div className="mt-12 flex flex-col items-center justify-center gap-3 py-20">
          <p className="text-gray-600">Couldn&apos;t load traffic data.</p>
          <p className="text-sm text-gray-400">Try refreshing the page.</p>
          <button
            type="button"
            onClick={load}
            className="text-sm text-blue-600 underline"
          >
            Retry
          </button>
        </div>
      </main>
    );
  }

  // ── Loading state ────────────────────────────────────────────────────────
  if (loadState === "loading") {
    return (
      <main className="mx-auto max-w-[1280px] px-4 py-8">
        <header className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">AI Traffic</h1>
          <p className="mt-1 text-sm text-gray-400">—</p>
        </header>
        <SkeletonChart />
        <div className="mt-6 flex flex-col gap-4 lg:flex-row">
          <div className="flex-1 rounded-lg border border-gray-200 bg-white">
            <div className="border-b border-gray-100 px-4 py-3">
              <div className="h-4 w-24 animate-pulse rounded bg-gray-100" />
            </div>
            <SkeletonRows />
          </div>
          <div className="flex-1 rounded-lg border border-gray-200 bg-white">
            <div className="border-b border-gray-100 px-4 py-3">
              <div className="h-4 w-28 animate-pulse rounded bg-gray-100" />
            </div>
            <SkeletonRows />
          </div>
        </div>
      </main>
    );
  }

  const matrix = matrixRef.current!;

  // ── Empty state ──────────────────────────────────────────────────────────
  if (matrix.grandTotal === 0) {
    return (
      <main className="mx-auto max-w-[1280px] px-4 py-8">
        <h1 className="text-2xl font-bold text-gray-900">AI Traffic</h1>
        <div className="flex flex-col items-center justify-center gap-2 py-20">
          <p className="font-medium text-gray-800">No AI traffic yet.</p>
          <p className="text-sm text-gray-500">
            Once AI crawlers visit your site, you&apos;ll see them here.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-[1280px] px-4 py-8">
      {/* Header */}
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">AI Traffic</h1>
        <p className="mt-1 text-sm text-gray-500">
          {matrix.grandTotal.toLocaleString()} visits from {matrix.activeBots.length} bots across{" "}
          {matrix.uniquePages} pages, last 90 days
        </p>
      </header>

      {/* Chart */}
      <TrafficChart
        chartData={chartData}
        matrix={matrix}
        visibleBots={visibleBots}
        onToggleBot={toggleBot}
      />

      {/* Bottom panels */}
      <div className="mt-6 flex flex-col gap-4 lg:flex-row">
        <TopPages pageTotals={matrix.pageTotals} />
        <TopCrawlers activeBots={matrix.activeBots} botTotals={matrix.botTotals} />
      </div>
    </main>
  );
}
