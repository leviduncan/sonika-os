import { NextResponse } from "next/server";
import { checkWebhookSecret } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { structureIntel } from "@/lib/ai/anthropic";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * Content-intelligence ingestion (PLAN.md §6.2). n8n fetches cheap sources
 * (RSS / X lists / competitor pages) and POSTs the raw text here; Claude Haiku
 * structures it into intel items, which we insert into `intel`.
 *
 * Body: { raw: string }  — the concatenated raw source material.
 * Optional: { replace?: boolean } to clear existing intel before inserting
 * (useful for a daily full refresh rather than append).
 */
export async function POST(req: Request) {
  if (!checkWebhookSecret(req)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let payload: { raw?: unknown; replace?: unknown };
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
  }

  const raw = payload.raw;
  if (typeof raw !== "string" || raw.trim() === "") {
    return NextResponse.json({ error: "`raw` source text is required" }, { status: 400 });
  }

  const items = await structureIntel(raw);
  if (items.length === 0) {
    return NextResponse.json({ inserted: 0, note: "no useful items extracted" });
  }

  const supabase = createAdminClient();

  if (payload.replace === true) {
    // Daily full refresh: clear before inserting. neq on a never-matching id
    // deletes all rows.
    await supabase.from("intel").delete().neq("id", "00000000-0000-0000-0000-000000000000");
  }

  const { error } = await supabase.from("intel").insert(
    items.map((it) => ({
      category: it.category,
      source: it.source,
      body: it.body,
      tag: it.tag,
    })),
  );

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ inserted: items.length }, { status: 201 });
}
