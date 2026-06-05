"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import type { Action, MonitoringEvent, Severity, ActionType } from "@/lib/types";
import { deriveActions } from "@/lib/deriveActions";
import { PlanBanner } from "@/components/actions/PlanBanner";
import { ActionCard } from "@/components/actions/ActionCard";
import { FilterRow } from "@/components/actions/FilterRow";
import { TabStrip } from "@/components/actions/TabStrip";
import { EmptyState } from "@/components/actions/EmptyState";

const STORAGE_KEY = "actionCentre.v1";

function LoadingSkeleton() {
  return (
    <div className="min-h-screen bg-white">
      <div className="h-10 animate-pulse bg-gray-100" />
      <div className="mx-auto max-w-[1280px] px-4 py-6">
        <div className="h-8 w-32 animate-pulse rounded bg-gray-100" />
        <div className="mt-2 h-4 w-96 animate-pulse rounded bg-gray-100" />
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-52 animate-pulse rounded-lg bg-gray-100" />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function ActionsPage() {
  const [actions, setActions] = useState<Action[]>([]);
  const [activeTab, setActiveTab] = useState<"active" | "dismissed">("active");
  const [severityFilter, setSeverityFilter] = useState<Severity | "all">("all");
  const [typeFilter, setTypeFilter] = useState<ActionType | "all">("all");
  const [hydrated, setHydrated] = useState(false);
  const [storageError, setStorageError] = useState(false);

  // ── Init: fetch → derive → merge with localStorage ───────────────────────
  useEffect(() => {
    async function init() {
      try {
        const res = await fetch("/monitoring-events.json");
        if (!res.ok) throw new Error("fetch failed");
        const events: MonitoringEvent[] = await res.json();
        const derived = deriveActions(events);

        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (raw) {
            const persisted: Action[] = JSON.parse(raw);
            const persistedMap = new Map(persisted.map((a) => [a.id, a]));
            const merged = derived.map((a) => {
              const saved = persistedMap.get(a.id);
              return saved ? { ...a, status: saved.status } : a;
            });
            setActions(merged);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
          } else {
            setActions(derived);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(derived));
          }
        } catch {
          setStorageError(true);
          setActions(derived);
        }
      } catch {
        // If fetch fails entirely, hydrate with empty list
        setActions([]);
      }

      setHydrated(true);
    }

    init();
  }, []);

  // ── Persist on every status change ───────────────────────────────────────
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(actions));
    } catch {
      setStorageError(true);
    }
  }, [actions, hydrated]);

  const handleAccept = useCallback((id: string) => {
    setActions((prev) => prev.map((a) => (a.id === id ? { ...a, status: "accepted" } : a)));
  }, []);

  const handleDismiss = useCallback((id: string) => {
    setActions((prev) => prev.map((a) => (a.id === id ? { ...a, status: "dismissed" } : a)));
  }, []);

  // ── Derived lists ─────────────────────────────────────────────────────────
  const activeFiltered = useMemo(
    () =>
      actions.filter(
        (a) =>
          a.status === "active" &&
          (severityFilter === "all" || a.severity === severityFilter) &&
          (typeFilter === "all" || a.type === typeFilter),
      ),
    [actions, severityFilter, typeFilter],
  );

  const dismissedFiltered = useMemo(
    () =>
      actions.filter(
        (a) =>
          a.status !== "active" &&
          (severityFilter === "all" || a.severity === severityFilter) &&
          (typeFilter === "all" || a.type === typeFilter),
      ),
    [actions, severityFilter, typeFilter],
  );

  const filtered = activeTab === "active" ? activeFiltered : dismissedFiltered;

  const availableTypes = useMemo(
    () => [...new Set(actions.map((a) => a.type))].sort() as ActionType[],
    [actions],
  );

  const isFiltered = severityFilter !== "all" || typeFilter !== "all";

  if (!hydrated) return <LoadingSkeleton />;

  return (
    <div className="min-h-screen bg-white">
      {/* Storage error notice */}
      {storageError && (
        <div className="border-b bg-yellow-50 px-4 py-2 text-sm text-yellow-800">
          Couldn&apos;t save your changes — they won&apos;t persist if you reload.
        </div>
      )}

      {/* Plan banner */}
      <PlanBanner />

      <main className="mx-auto max-w-[1280px] px-4 py-6">
        {/* Page title */}
        <h1 className="text-2xl font-bold text-gray-900">Actions</h1>
        <p className="mt-1 text-sm text-gray-500">
          Prioritized recommendations to improve AI visibility, performance, and coverage.
        </p>

        {/* Filter row */}
        <FilterRow
          severity={severityFilter}
          type={typeFilter}
          availableTypes={availableTypes}
          onSeverityChange={setSeverityFilter}
          onTypeChange={setTypeFilter}
        />

        {/* AI Suggestions section */}
        <div className="mt-6">
          <h2 className="text-lg font-semibold text-gray-900">AI Suggestions</h2>
          <p className="mt-0.5 text-sm text-gray-500">
            Promptwatch detected {activeFiltered.length}{" "}
            {activeFiltered.length === 1 ? "new action" : "new actions"} from your recent
            monitoring data.
          </p>
        </div>

        {/* Tab strip */}
        <TabStrip
          activeCount={activeFiltered.length}
          dismissedCount={dismissedFiltered.length}
          selected={activeTab}
          onChange={setActiveTab}
        />

        {/* Card grid or empty state */}
        {filtered.length === 0 ? (
          <EmptyState
            tab={activeTab}
            isFiltered={isFiltered}
            onClearFilters={() => {
              setSeverityFilter("all");
              setTypeFilter("all");
            }}
          />
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((action) => (
              <ActionCard
                key={action.id}
                action={action}
                onAccept={handleAccept}
                onDismiss={handleDismiss}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
