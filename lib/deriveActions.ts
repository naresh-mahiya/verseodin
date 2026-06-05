import type {
  MonitoringEvent,
  CitationMissedEvent,
  CompetitorCitedInsteadEvent,
  RedditCompetitorMentionEvent,
  ArticlePublishedWithCompetitorsEvent,
  Action,
  ActionType,
  Severity,
} from "@/lib/types";

// ─── Severity thresholds ───────────────────────────────────────────────────────
const REDDIT_HIGH_THRESHOLD = 50;
const REDDIT_MED_THRESHOLD = 15;

const ARTICLE_HIGH_TRAFFIC = 50000;
const ARTICLE_MED_TRAFFIC = 10000;

const CITATION_HIGH_CLUSTER = 3;
const CITATION_MED_CLUSTER = 2;

const COMPETITOR_HIGH_POSITION = 1;
const COMPETITOR_MED_POSITION = 3;

// ─── Stable deterministic ID (djb2 hash — no Math.random()) ───────────────────
function stableId(prefix: string, sourceIds: string[]): string {
  const sorted = [...sourceIds].sort().join("_");
  let hash = 5381;
  for (let i = 0; i < sorted.length; i++) {
    hash = ((hash << 5) + hash) ^ sorted.charCodeAt(i);
  }
  return `${prefix}_${(hash >>> 0).toString(36)}`;
}

// ─── Per-event-type handler rules ─────────────────────────────────────────────

type RedditHandler = {
  eventType: "reddit_competitor_mention";
  actionType: ActionType;
  severityFn: (e: RedditCompetitorMentionEvent) => Severity;
  titleFn: (e: RedditCompetitorMentionEvent) => string;
  descriptionFn: (e: RedditCompetitorMentionEvent) => string;
};

type ArticleHandler = {
  eventType: "article_published_with_competitors";
  actionType: ActionType;
  severityFn: (e: ArticlePublishedWithCompetitorsEvent) => Severity;
  titleFn: (e: ArticlePublishedWithCompetitorsEvent) => string;
  descriptionFn: (e: ArticlePublishedWithCompetitorsEvent) => string;
};

type CitationHandler = {
  eventType: "citation_missed";
  actionType: ActionType;
  shouldAggregate: true;
  groupKeyFn: (e: CitationMissedEvent) => string;
};

type CompetitorHandler = {
  eventType: "competitor_cited_instead";
  actionType: ActionType;
  severityFn: (e: CompetitorCitedInsteadEvent) => Severity;
  titleFn: (e: CompetitorCitedInsteadEvent) => string;
  descriptionFn: (e: CompetitorCitedInsteadEvent) => string;
};

const REDDIT_RULE: RedditHandler = {
  eventType: "reddit_competitor_mention",
  actionType: "reddit",
  severityFn: (e) => {
    const score = e.upvotes + e.comment_count;
    if (score >= REDDIT_HIGH_THRESHOLD) return "high";
    if (score >= REDDIT_MED_THRESHOLD) return "medium";
    return "low";
  },
  titleFn: (e) => `Engage with "${e.thread_title}"`,
  descriptionFn: (e) =>
    `A Reddit thread mentioning competitors has ${e.upvotes} upvotes and ${e.comment_count} comments on ${e.subreddit}. Engaging here can increase your brand's visibility in AI-sourced answers.`,
};

const ARTICLE_RULE: ArticleHandler = {
  eventType: "article_published_with_competitors",
  actionType: "outreach",
  severityFn: (e) => {
    if (e.estimated_monthly_traffic >= ARTICLE_HIGH_TRAFFIC) return "high";
    if (e.estimated_monthly_traffic >= ARTICLE_MED_TRAFFIC) return "medium";
    return "low";
  },
  titleFn: (e) => `Pitch "${e.article_title}" author for inclusion`,
  descriptionFn: (e) =>
    `A new article in ${e.publication} mentions competitors but not you. With ~${e.estimated_monthly_traffic.toLocaleString()} monthly visitors, outreach here could drive meaningful AI citation coverage.`,
};

const CITATION_RULE: CitationHandler = {
  eventType: "citation_missed",
  actionType: "content",
  shouldAggregate: true,
  groupKeyFn: (e) => e.prompt.toLowerCase().trim().slice(0, 60),
};

const COMPETITOR_RULE: CompetitorHandler = {
  eventType: "competitor_cited_instead",
  actionType: "content",
  severityFn: (e) => {
    if (e.position <= COMPETITOR_HIGH_POSITION) return "high";
    if (e.position <= COMPETITOR_MED_POSITION) return "medium";
    return "low";
  },
  titleFn: (e) => `Outrank ${e.competitor_brand} for "${e.source_title}"`,
  descriptionFn: (e) =>
    `${e.competitor_brand} is being cited at position ${e.position} instead of you${e.source_type !== "youtube" ? ` in "${e.source_title}"` : ""}. Strengthening your content on this topic can shift the citation to your brand.`,
};

// ─── Main derivation function ──────────────────────────────────────────────────
export function deriveActions(events: MonitoringEvent[]): Action[] {
  const actions: Action[] = [];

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

  // Reddit events — one Action per event
  for (const event of redditEvents) {
    actions.push({
      id: stableId(REDDIT_RULE.eventType, [event.id]),
      type: REDDIT_RULE.actionType,
      severity: REDDIT_RULE.severityFn(event),
      title: REDDIT_RULE.titleFn(event),
      description: REDDIT_RULE.descriptionFn(event),
      source_event_ids: [event.id],
      created_at: event.created_at,
      status: "active",
    });
  }

  // Article events — one Action per event
  for (const event of articleEvents) {
    actions.push({
      id: stableId(ARTICLE_RULE.eventType, [event.id]),
      type: ARTICLE_RULE.actionType,
      severity: ARTICLE_RULE.severityFn(event),
      title: ARTICLE_RULE.titleFn(event),
      description: ARTICLE_RULE.descriptionFn(event),
      source_event_ids: [event.id],
      created_at: event.created_at,
      status: "active",
    });
  }

  // Citation missed — aggregate by normalized prompt
  const citationClusters = new Map<string, CitationMissedEvent[]>();
  for (const event of citationEvents) {
    const key = CITATION_RULE.groupKeyFn(event);
    if (!citationClusters.has(key)) citationClusters.set(key, []);
    citationClusters.get(key)!.push(event);
  }

  for (const clusterEvents of citationClusters.values()) {
    const sourceIds = clusterEvents.map((e) => e.id);
    const id = stableId(CITATION_RULE.eventType, sourceIds);
    const count = clusterEvents.length;
    const severity: Severity =
      count >= CITATION_HIGH_CLUSTER ? "high" : count >= CITATION_MED_CLUSTER ? "medium" : "low";
    const representative = clusterEvents[0];

    actions.push({
      id,
      type: CITATION_RULE.actionType,
      severity,
      title:
        count > 1
          ? `Publish content for ${count} unanswered prompts similar to "${representative.prompt}"`
          : `Publish content answering "${representative.prompt}"`,
      description:
        count > 1
          ? `${count} monitoring events show AI systems answering similar prompts without citing you. A single well-optimized page could address all of them.`
          : `AI systems are answering this prompt without citing your content. Publishing a targeted page could capture this gap.`,
      source_event_ids: sourceIds,
      created_at: representative.created_at,
      status: "active",
    });
  }

  // Competitor cited instead — one Action per event
  for (const event of competitorEvents) {
    actions.push({
      id: stableId(COMPETITOR_RULE.eventType, [event.id]),
      type: COMPETITOR_RULE.actionType,
      severity: COMPETITOR_RULE.severityFn(event),
      title: COMPETITOR_RULE.titleFn(event),
      description: COMPETITOR_RULE.descriptionFn(event),
      source_event_ids: [event.id],
      created_at: event.created_at,
      status: "active",
    });
  }

  // Sort: high → medium → low, then created_at desc within same severity
  const severityOrder: Record<Severity, number> = { high: 0, medium: 1, low: 2 };
  actions.sort((a, b) => {
    const sOrd = severityOrder[a.severity] - severityOrder[b.severity];
    if (sOrd !== 0) return sOrd;
    return b.created_at.localeCompare(a.created_at);
  });

  return actions;
}
