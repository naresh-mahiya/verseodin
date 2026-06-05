# Verseodin — Senior Frontend Trial

A paid 1-day trial to ship two small prototype features. Independent of any production codebase. Mock data. Your build.

---

## Setup

```bash
git clone <repo-url>
cd verseodin-trial-2026
nvm use            # Node 22 per .nvmrc
npm install
npm run seed       # generates public/visits.json + public/monitoring-events.json
npm run dev        # http://localhost:3000
```

No environment variables needed. No backend. Both JSON data files are `.gitignore`'d — reviewers regenerate by running `npm run seed`.

---

## What I built

### Feature 1 — AI Traffic Dashboard (`/traffic`)

Built the full AI Traffic Dashboard at `/traffic`. The page fetches `visits.json` on mount, runs `aggregateVisits()` to reduce 100,000 `AiVisit` records into a `DailyBotMatrix` in a single O(n) pass, and stores the result in a `useRef` so it is never recomputed. Legend toggles mutate only a `Set<BotName>` in state, then `toChartData()` re-renders in O(90 × 7) ≈ 630 iterations — well under 1ms.

The chart is a Recharts stacked bar chart with a custom tooltip showing per-bot counts (non-zero only) and a bold total. A clickable legend strip above the chart lets you toggle each bot; toggled-off bots show at 40% opacity. A Top Pages panel lists the 8 most-visited paths with relative-width fill bars. A Top Crawlers panel shows the 8 bots ranked by total visits, each with a colored initial-letter avatar and parent company. All four states are implemented: loading skeleton, error + retry, empty, and all-bots-hidden inline message.

### Feature 2 — Action Centre (`/actions`)

Built the Action Centre at `/actions`. Raw monitoring events are transformed by `deriveActions()` into 15–30 prioritized Action cards using a rules table that maps each of the 4 event types to an `ActionType`, severity heuristic, and copy template. Adding a new event type is one new entry in the rules table — no switch statement changes.

Users can Accept or Dismiss cards. Status persists to `localStorage` under the key `actionCentre.v1`. On next load, the fresh derivation is merged with the persisted statuses so no action "resets" unless its source event has disappeared. Severity and Action-type dropdowns compose correctly (both filters apply simultaneously). All three empty states are implemented: no active actions, filtered-out active actions, and empty dismissed tab. The page gates rendering on `hydrated` to prevent an empty flash before `localStorage` is checked.

---

## Derivation rules

All four event types use aggregation before producing Actions — the same event stream always produces the same Action IDs (stable djb2 hash over sorted source event IDs).

**`reddit_competitor_mention` → `reddit` action** (aggregated by `thread_url`): multiple detections of the same thread are merged. Severity = high if cumulative `upvotes + comment_count ≥ 100`, medium if `≥ 30`, else low. The representative event (highest engagement) supplies the title.

**`article_published_with_competitors` → `outreach` action** (aggregated by `article_url`): repeated scans of the same article merge into one pitch-the-author action. Severity uses the max `estimated_monthly_traffic` in the group: high ≥ 50,000, medium ≥ 10,000, else low.

**`citation_missed` → `content` action** (aggregated by normalized prompt, first 60 chars): multiple missed citations on the same query cluster into one "publish a gap article" action. Severity = high if cluster ≥ 3 events, medium if 2, low if 1.

**`competitor_cited_instead` → `content` action** (aggregated by `competitor_brand`): all citations of the same competitor roll up into one "close the citation gap" action. Severity uses the best (lowest) position: high = position 1, medium ≤ 3, else low.

The final list is sorted by severity then recency and capped at 28 items — keeping the queue scannable and focused on the highest-impact actions.

---

## What I cut and why

- **Date-range filter (7d / 30d / 90d) in Feature 1** — cut to stay within time budget. The page always shows the full 90-day window. The `DailyBotMatrix` structure would make this straightforward to add: slice `sortedDates` and `toChartData` would reflect the filtered set in O(numDays × numBots).
- **Undo button in Feature 2** — skipped as an optional item. The dismiss flow is intentionally simple; undo would require a history stack or a soft-delete UI pattern.
- **Source URL linking on ActionCards** — the `source_url` field is stored in `Action` but not linked in the card UI. Adding it is a one-line change.
- **Action queue capped at 28** — the raw seed produces 94 aggregated actions (53 unique Reddit threads, 19 articles, 15 citation clusters, 7 competitor groups). Surfacing all 94 defeats the "10-minute triage" product goal, so the queue is capped at the top 28 by severity then recency.

---

## AI tool usage

Used Claude Code (claude-sonnet-4-6) throughout: scaffolding the file structure, writing the `aggregateVisits` aggregation loop and `toChartData` helper, the rules-table pattern in `deriveActions`, and component skeletons. All type field names were verified against `lib/types.ts` before writing (the plan contained several mismatches — `path` vs `page_path`, `type` vs `event_type`, single string vs string array in `BOT_UA_SUBSTRINGS` — which were caught and corrected during implementation). The severity thresholds, microcopy strings, and localStorage merge strategy were taken directly from the spec and verified for correctness. All generated code was reviewed line-by-line before accepting.

Performance was the primary design constraint: the matrix is computed once in a `useEffect`/`useRef` pattern, not inside a `useMemo` that would re-run on legend changes. The legend toggle path is deliberately limited to `Set<BotName>` state mutation → `toChartData` (O(630)) → Recharts re-render.

---

## What I'd do in week 2

- Move `aggregateVisits` to a Web Worker so the 100k-row parse never blocks the main thread, even momentarily.
- Add the 7d / 30d / 90d date-range toggle — the `DailyBotMatrix` already has `sortedDates`; it's a `slice` + a `useMemo` key change.
- Add per-action source URL linking in Action Centre cards using the `source_url` field already on the `Action` type.
- Add 3 unit tests: (1) `aggregateVisits` correctness on a known fixture, (2) `deriveActions` idempotency (same input → same IDs), (3) the `localStorage` merge strategy doesn't reset previously-dismissed cards.
- Deploy to Vercel with a preview URL so reviewers can interact without a local setup.
- Add keyboard accessibility polish: `Escape` to clear filters, `ArrowLeft`/`ArrowRight` on the tab strip.
