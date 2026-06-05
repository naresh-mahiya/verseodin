import type {
  MonitoringEvent,
  CitationMissedEvent,
  CompetitorCitedInsteadEvent,
  RedditCompetitorMentionEvent,
  ArticlePublishedWithCompetitorsEvent,
  Action,
  Severity,
} from "@/lib/types";

// ─── Severity thresholds ───────────────────────────────────────────────────────
const REDDIT_HIGH_THRESHOLD = 100;  // cumulative upvotes + comments across group ≥ 100 → high
const REDDIT_MED_THRESHOLD = 30;    // ≥ 30 → medium, else low

const ARTICLE_HIGH_TRAFFIC = 50000; // max estimated_monthly_traffic in group ≥ 50k → high
const ARTICLE_MED_TRAFFIC = 10000;  // ≥ 10k → medium, else low

const CITATION_HIGH_CLUSTER = 3;    // ≥ 3 events with same/similar prompt → high
const CITATION_MED_CLUSTER = 2;     // 2 → medium, 1 → low

const COMPETITOR_HIGH_POSITION = 1; // best (lowest) position in group ≤ 1 → high
const COMPETITOR_MED_POSITION = 3;  // ≤ 3 → medium, else low

// Maximum actions to surface — keeps the queue scannable
const ACTION_CAP = 28;

// ─── Stable deterministic ID (djb2 hash — no Math.random()) ───────────────────
function stableId(prefix: string, sourceIds: string[]): string {
  const sorted = [...sourceIds].sort().join("_");
  let hash = 5381;
  for (let i = 0; i < sorted.length; i++) {
    hash = ((hash << 5) + hash) ^ sorted.charCodeAt(i);
  }
  return `${prefix}_${(hash >>> 0).toString(36)}`;
}

// ─── Aggregation helpers ───────────────────────────────────────────────────────

function groupBy<T>(items: T[], keyFn: (item: T) => string): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const key = keyFn(item);
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(item);
  }
  return map;
}

// ─── Per-type derivation ───────────────────────────────────────────────────────

function deriveRedditActions(events: RedditCompetitorMentionEvent[]): Action[] {
  // Aggregate by thread_url: the same thread might be detected multiple times.
  // Group into unique threads; use cumulative engagement for severity.
  const groups = groupBy(events, (e) => e.thread_url);
  const actions: Action[] = [];

  for (const threadEvents of groups.values()) {
    const sourceIds = threadEvents.map((e) => e.id);
    const id = stableId("reddit_competitor_mention", sourceIds);

    const totalScore = threadEvents.reduce(
      (s, e) => s + e.upvotes + e.comment_count,
      0,
    );
    const severity: Severity =
      totalScore >= REDDIT_HIGH_THRESHOLD
        ? "high"
        : totalScore >= REDDIT_MED_THRESHOLD
          ? "medium"
          : "low";

    // Use the event with highest upvotes as the representative
    const rep = threadEvents.reduce((best, e) =>
      e.upvotes + e.comment_count > best.upvotes + best.comment_count ? e : best,
    );

    actions.push({
      id,
      type: "reddit",
      severity,
      title: `Engage with "${rep.thread_title}"`,
      description:
        `A Reddit thread in ${rep.subreddit} mentioning competitors has ${rep.upvotes} upvotes and ${rep.comment_count} comments. Engaging here can increase your brand's visibility in AI-sourced answers.`,
      source_event_ids: sourceIds,
      created_at: rep.created_at,
      status: "active",
    });
  }

  return actions;
}

function deriveArticleActions(events: ArticlePublishedWithCompetitorsEvent[]): Action[] {
  // Aggregate by article_url: the same article might be detected multiple times
  // as more competitor mentions are found. Take highest traffic for severity.
  const groups = groupBy(events, (e) => e.article_url);
  const actions: Action[] = [];

  for (const articleEvents of groups.values()) {
    const sourceIds = articleEvents.map((e) => e.id);
    const id = stableId("article_published_with_competitors", sourceIds);

    const maxTraffic = Math.max(...articleEvents.map((e) => e.estimated_monthly_traffic));
    const severity: Severity =
      maxTraffic >= ARTICLE_HIGH_TRAFFIC
        ? "high"
        : maxTraffic >= ARTICLE_MED_TRAFFIC
          ? "medium"
          : "low";

    const rep = articleEvents.reduce((best, e) =>
      e.estimated_monthly_traffic > best.estimated_monthly_traffic ? e : best,
    );

    actions.push({
      id,
      type: "outreach",
      severity,
      title: `Pitch "${rep.article_title}" author for inclusion`,
      description:
        `A new article in ${rep.publication} mentions competitors but not you. With ~${maxTraffic.toLocaleString()} monthly visitors, outreach here could drive meaningful AI citation coverage.`,
      source_event_ids: sourceIds,
      created_at: rep.created_at,
      status: "active",
    });
  }

  return actions;
}

function deriveCitationActions(events: CitationMissedEvent[]): Action[] {
  // Aggregate by normalized prompt: multiple citation_missed events on similar
  // prompts roll up into one "publish a gap article" action. Cluster size
  // drives severity (more gaps = higher priority to fill).
  const groups = groupBy(events, (e) => e.prompt.toLowerCase().trim().slice(0, 60));
  const actions: Action[] = [];

  for (const clusterEvents of groups.values()) {
    const sourceIds = clusterEvents.map((e) => e.id);
    const id = stableId("citation_missed", sourceIds);
    const count = clusterEvents.length;

    const severity: Severity =
      count >= CITATION_HIGH_CLUSTER ? "high" : count >= CITATION_MED_CLUSTER ? "medium" : "low";

    const rep = clusterEvents[0];

    actions.push({
      id,
      type: "content",
      severity,
      title:
        count > 1
          ? `Publish content for ${count} unanswered prompts similar to "${rep.prompt}"`
          : `Publish content answering "${rep.prompt}"`,
      description:
        count > 1
          ? `${count} monitoring events show AI systems answering similar prompts without citing you. A single well-optimized page could address all of them.`
          : `AI systems are answering this prompt without citing your content. Publishing a targeted page could capture this gap.`,
      source_event_ids: sourceIds,
      created_at: rep.created_at,
      status: "active",
    });
  }

  return actions;
}

function deriveCompetitorActions(events: CompetitorCitedInsteadEvent[]): Action[] {
  // Aggregate by competitor_brand: multiple citations of the same competitor
  // across different sources → one "close the citation gap" action.
  // Severity based on the most prominent citation (lowest position number).
  const groups = groupBy(events, (e) => e.competitor_brand);
  const actions: Action[] = [];

  for (const competitorEvents of groups.values()) {
    const sourceIds = competitorEvents.map((e) => e.id);
    const id = stableId("competitor_cited_instead", sourceIds);

    const bestPosition = Math.min(...competitorEvents.map((e) => e.position));
    const severity: Severity =
      bestPosition <= COMPETITOR_HIGH_POSITION
        ? "high"
        : bestPosition <= COMPETITOR_MED_POSITION
          ? "medium"
          : "low";

    const rep = competitorEvents.reduce((best, e) =>
      e.position < best.position ? e : best,
    );
    const count = competitorEvents.length;

    actions.push({
      id,
      type: "content",
      severity,
      title:
        count > 1
          ? `Close the citation gap with ${rep.competitor_brand} (${count} citations)`
          : `Outrank ${rep.competitor_brand} for "${rep.source_title}"`,
      description:
        count > 1
          ? `${rep.competitor_brand} is being cited instead of you in ${count} sources (best position: ${bestPosition}). Strengthening your content on these topics can shift citations to your brand.`
          : `${rep.competitor_brand} is being cited at position ${rep.position} instead of you. Strengthening your content on this topic can shift the citation to your brand.`,
      source_event_ids: sourceIds,
      created_at: rep.created_at,
      status: "active",
    });
  }

  return actions;
}

// ─── Main derivation function ──────────────────────────────────────────────────
export function deriveActions(events: MonitoringEvent[]): Action[] {
  const redditEvents: RedditCompetitorMentionEvent[] = [];
  const articleEvents: ArticlePublishedWithCompetitorsEvent[] = [];
  const citationEvents: CitationMissedEvent[] = [];
  const competitorEvents: CompetitorCitedInsteadEvent[] = [];

  for (const event of events) {
    switch (event.event_type) {
      case "reddit_competitor_mention":
        redditEvents.push(event);
        break;
      case "article_published_with_competitors":
        articleEvents.push(event);
        break;
      case "citation_missed":
        citationEvents.push(event);
        break;
      case "competitor_cited_instead":
        competitorEvents.push(event);
        break;
    }
  }

  const actions: Action[] = [
    ...deriveRedditActions(redditEvents),
    ...deriveArticleActions(articleEvents),
    ...deriveCitationActions(citationEvents),
    ...deriveCompetitorActions(competitorEvents),
  ];

  // Sort: high → medium → low, then most recent first within same severity
  const severityOrder: Record<Severity, number> = { high: 0, medium: 1, low: 2 };
  actions.sort((a, b) => {
    const sOrd = severityOrder[a.severity] - severityOrder[b.severity];
    if (sOrd !== 0) return sOrd;
    return b.created_at.localeCompare(a.created_at);
  });

  // Cap to keep the queue actionable and scannable
  return actions.slice(0, ACTION_CAP);
}
