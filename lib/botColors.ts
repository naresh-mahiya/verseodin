import type { BotName } from "@/lib/types";

export const BOT_COLORS: Record<BotName, string> = {
  GPTBot: "#10a37f",
  "ChatGPT-User": "#1a7f5a",
  "OAI-SearchBot": "#0ea271",
  ClaudeBot: "#c96442",
  PerplexityBot: "#5436da",
  "Perplexity-User": "#7c5ce0",
  "Google-Extended": "#4285f4",
};

export const BOT_DISPLAY_NAMES: Record<BotName, { display: string; parent: string }> = {
  GPTBot: { display: "GPTBot", parent: "OpenAI" },
  "ChatGPT-User": { display: "ChatGPT-User", parent: "OpenAI" },
  "OAI-SearchBot": { display: "OAI-SearchBot", parent: "OpenAI" },
  ClaudeBot: { display: "ClaudeBot", parent: "Anthropic" },
  PerplexityBot: { display: "PerplexityBot", parent: "Perplexity" },
  "Perplexity-User": { display: "Perplexity-User", parent: "Perplexity" },
  "Google-Extended": { display: "Google-Extended", parent: "Google" },
};
