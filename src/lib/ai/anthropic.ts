import Anthropic from "@anthropic-ai/sdk";
import type { IntelCategory, Persona, Priority } from "@/lib/database.types";
import { loadPersonaContext } from "@/lib/ai/personas";

/**
 * Anthropic helpers (PLAN.md §3, §6). Server-only — ANTHROPIC_API_KEY never
 * reaches the browser. Uses structured outputs (output_config.format) so the
 * JSON shape is guaranteed rather than parsed defensively from prose.
 *
 * Model guidance (PLAN.md §6): Sonnet for advisor reasoning, Haiku for cheap
 * ingestion structuring. Note: the `effort` param works on Sonnet 4.6 but errors
 * on Haiku 4.5, so it's only set for advisor calls.
 */

export const ADVISOR_MODEL = "claude-sonnet-4-6";
export const INGEST_MODEL = "claude-haiku-4-5";

let client: Anthropic | null = null;
function getClient(): Anthropic {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error("Missing ANTHROPIC_API_KEY (server env).");
  }
  client ??= new Anthropic();
  return client;
}

// First text block of a response, with any stray ```json fences stripped.
function extractJson<T>(message: Anthropic.Message): T {
  const block = message.content.find((b) => b.type === "text");
  const raw = block && block.type === "text" ? block.text : "";
  const cleaned = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
  return JSON.parse(cleaned) as T;
}

// All text blocks of a response, concatenated (for free-form chat replies).
function extractText(message: Anthropic.Message): string {
  return message.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("")
    .trim();
}

// ---------- Ask the Team (Level 2 on-demand chat) ----------

export type ChatTurn = { role: "user" | "assistant"; content: string };

/**
 * Free-form advisor reply for the "Ask the Team" panel (PLAN.md §3 Level 2).
 * Same system-prompt assembly as the weekly brief (persona + shared context +
 * live snapshot), plus the thread history. Returns plain text.
 */
export async function askAdvisor(
  persona: Persona,
  snapshot: string,
  history: ChatTurn[],
): Promise<string> {
  const personaContext = await loadPersonaContext(persona);
  const system = `${personaContext}\n\n---\n\n${snapshot}`;

  const message = await getClient().messages.create({
    model: ADVISOR_MODEL,
    max_tokens: 2048,
    system,
    output_config: { effort: "low" },
    messages: history,
  });

  return extractText(message);
}

// ---------- Advisor recommendation (Level 1 weekly brief) ----------

export type RecommendationJson = {
  recommendation: string;
  priority: Priority;
  rationale: string;
  suggested_action: string;
};

const RECOMMENDATION_SCHEMA = {
  type: "object",
  properties: {
    recommendation: {
      type: "string",
      description: "The single recommendation, <= 280 characters. No preamble.",
    },
    priority: { type: "string", enum: ["high", "medium", "low"] },
    rationale: { type: "string", description: "1-2 sentences of why." },
    suggested_action: {
      type: "string",
      description: "One concrete next step Darrin can do this week.",
    },
  },
  required: ["recommendation", "priority", "rationale", "suggested_action"],
  additionalProperties: false,
} as const;

/**
 * Generate one recommendation from a persona, given the live snapshot.
 * Assembles persona + shared context as the system prompt (PLAN.md §3).
 */
export async function generateRecommendation(
  persona: Persona,
  snapshot: string,
): Promise<RecommendationJson> {
  const system = await loadPersonaContext(persona);

  const message = await getClient().messages.create({
    model: ADVISOR_MODEL,
    max_tokens: 1024,
    system,
    output_config: {
      effort: "low",
      format: { type: "json_schema", schema: RECOMMENDATION_SCHEMA },
    },
    messages: [
      {
        role: "user",
        content: [
          snapshot,
          "",
          "Give Darrin the single highest-leverage recommendation for this week, " +
            "through your lens. Return only the structured recommendation.",
        ].join("\n"),
      },
    ],
  });

  return extractJson<RecommendationJson>(message);
}

// ---------- Content-intel structuring (daily ingestion) ----------

export type IntelItemJson = {
  category: IntelCategory;
  source: string;
  body: string;
  tag: string;
};

const INTEL_SCHEMA = {
  type: "object",
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        properties: {
          category: {
            type: "string",
            enum: ["competitors", "x_signals", "top_comments", "trends"],
          },
          source: { type: "string", description: "Short label for where it came from." },
          body: { type: "string", description: "One-line insight." },
          tag: { type: "string", description: "Short tag, e.g. pricing, pain, objection." },
        },
        required: ["category", "source", "body", "tag"],
        additionalProperties: false,
      },
    },
  },
  required: ["items"],
  additionalProperties: false,
} as const;

const INTEL_SYSTEM =
  "You are a content-intelligence analyst for Sonika, a white-label AI voice " +
  "SaaS for marketing agencies. You distill raw source material into a few crisp, " +
  "useful intelligence items for a solo founder's dashboard. Categories: " +
  "competitors (competitor moves), x_signals (market/X chatter), top_comments " +
  "(objections worth mining), trends (broader shifts). Keep each item to one " +
  "tight line. Drop anything not genuinely useful.";

/**
 * Structure raw source text into intel items (PLAN.md §6.2). Cheap Haiku call;
 * no `effort` param (errors on Haiku 4.5).
 */
export async function structureIntel(rawText: string): Promise<IntelItemJson[]> {
  const message = await getClient().messages.create({
    model: INGEST_MODEL,
    max_tokens: 2048,
    system: INTEL_SYSTEM,
    output_config: { format: { type: "json_schema", schema: INTEL_SCHEMA } },
    messages: [
      {
        role: "user",
        content:
          "Structure the following raw source material into intel items:\n\n" + rawText,
      },
    ],
  });

  const { items } = extractJson<{ items: IntelItemJson[] }>(message);
  return items;
}
