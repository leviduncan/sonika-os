import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { buildSnapshot } from "@/lib/ai/snapshot";
import { askAdvisor, type ChatTurn } from "@/lib/ai/anthropic";
import type { Persona } from "@/lib/database.types";

export const runtime = "nodejs";
export const maxDuration = 60;

const PERSONAS: Persona[] = ["bryce", "michelle", "stacy"];
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * "Ask the Team" on-demand chat (PLAN.md §3 Level 2, §5.9). This route is
 * USER-facing (Darrin in the browser), so it authenticates via the Supabase
 * session — not the webhook secret. Reuses the same persona + snapshot assembly
 * as the weekly brief, plus the thread history; persists both turns to `messages`.
 *
 * Body: { persona, message, thread_id? }
 */
export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let payload: { persona?: unknown; message?: unknown; thread_id?: unknown };
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
  }

  const persona = payload.persona;
  const message = payload.message;
  if (typeof persona !== "string" || !PERSONAS.includes(persona as Persona)) {
    return NextResponse.json(
      { error: `persona must be one of ${PERSONAS.join(", ")}` },
      { status: 400 },
    );
  }
  if (typeof message !== "string" || message.trim() === "") {
    return NextResponse.json({ error: "message is required" }, { status: 400 });
  }

  const threadId =
    typeof payload.thread_id === "string" && UUID_RE.test(payload.thread_id)
      ? payload.thread_id
      : randomUUID();

  // Load prior turns in this thread for context.
  const { data: prior } = await supabase
    .from("messages")
    .select("role, content")
    .eq("thread_id", threadId)
    .eq("persona", persona as Persona)
    .order("created_at", { ascending: true });

  const history: ChatTurn[] = [
    ...(prior ?? []).map((m) => ({ role: m.role, content: m.content })),
    { role: "user", content: message },
  ];

  const snapshot = await buildSnapshot(supabase);

  let reply: string;
  try {
    reply = await askAdvisor(persona as Persona, snapshot, history);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "advisor call failed" },
      { status: 502 },
    );
  }

  // Persist both turns.
  const { error: insertErr } = await supabase.from("messages").insert([
    { persona: persona as Persona, role: "user", content: message, thread_id: threadId },
    { persona: persona as Persona, role: "assistant", content: reply, thread_id: threadId },
  ]);
  if (insertErr) {
    // The reply is still useful even if persistence failed — return it, but say so.
    return NextResponse.json(
      { thread_id: threadId, reply, warning: `not saved: ${insertErr.message}` },
      { status: 200 },
    );
  }

  return NextResponse.json({ thread_id: threadId, reply }, { status: 200 });
}
