import { NextResponse } from "next/server";
import { checkWebhookSecret } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { buildSnapshot } from "@/lib/ai/snapshot";
import { generateRecommendation } from "@/lib/ai/anthropic";
import type { Persona } from "@/lib/database.types";

export const runtime = "nodejs"; // needs Node fs (persona files) + Anthropic SDK
export const maxDuration = 60;

const PERSONAS: Persona[] = ["bryce", "michelle", "stacy"];

/**
 * Weekly advisor briefing (PLAN.md §3 Level 1, §6.1). n8n cron (Mon ~6am ET)
 * POSTs here with the shared secret. For each persona: read the live snapshot →
 * call Claude → insert into `recommendations` with source = 'weekly_brief'.
 */
export async function POST(req: Request) {
  if (!checkWebhookSecret(req)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const supabase = createAdminClient();
  const snapshot = await buildSnapshot(supabase);

  const results = await Promise.allSettled(
    PERSONAS.map(async (persona) => {
      const rec = await generateRecommendation(persona, snapshot);
      const { error } = await supabase.from("recommendations").insert({
        persona,
        body: rec.recommendation,
        priority: rec.priority,
        rationale: rec.rationale,
        suggested_action: rec.suggested_action,
        status: "new",
        source: "weekly_brief",
      });
      if (error) throw new Error(`${persona}: ${error.message}`);
      return persona;
    }),
  );

  const inserted = results.filter((r) => r.status === "fulfilled").length;
  const errors = results
    .filter((r): r is PromiseRejectedResult => r.status === "rejected")
    .map((r) => String(r.reason));

  // Partial success is fine — return what landed plus any failures.
  return NextResponse.json(
    { inserted, total: PERSONAS.length, errors },
    { status: errors.length && inserted === 0 ? 502 : 200 },
  );
}
