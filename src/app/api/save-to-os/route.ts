import { NextResponse } from "next/server";
import { checkWebhookSecret } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Persona, Priority } from "@/lib/database.types";

export const runtime = "nodejs";

const PERSONAS: Persona[] = ["bryce", "michelle", "stacy"];
const PRIORITIES: Priority[] = ["high", "medium", "low"];

/**
 * The "save to OS" bridge (PLAN.md §3, §6.3). Lets Darrin push a good take from
 * a separate Claude chat into the dashboard. Secret-protected; inserts into
 * `recommendations` with source = 'pushed_from_chat'.
 *
 * Body: { persona, recommendation, priority?, rationale?, suggested_action? }
 * (the shared secret travels in the x-webhook-secret header, not the body).
 */
export async function POST(req: Request) {
  if (!checkWebhookSecret(req)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let payload: Record<string, unknown>;
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
  }

  const persona = payload.persona;
  const recommendation = payload.recommendation;
  if (typeof persona !== "string" || !PERSONAS.includes(persona as Persona)) {
    return NextResponse.json(
      { error: `persona must be one of ${PERSONAS.join(", ")}` },
      { status: 400 },
    );
  }
  if (typeof recommendation !== "string" || recommendation.trim() === "") {
    return NextResponse.json({ error: "recommendation is required" }, { status: 400 });
  }

  const priority =
    typeof payload.priority === "string" && PRIORITIES.includes(payload.priority as Priority)
      ? (payload.priority as Priority)
      : null;
  const rationale = typeof payload.rationale === "string" ? payload.rationale : null;
  const suggested_action =
    typeof payload.suggested_action === "string" ? payload.suggested_action : null;

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("recommendations")
    .insert({
      persona: persona as Persona,
      body: recommendation,
      priority,
      rationale,
      suggested_action,
      status: "new",
      source: "pushed_from_chat",
    })
    .select("id")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true, id: data.id }, { status: 201 });
}
