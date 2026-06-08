import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 30;

/**
 * Launchpad action proxy (PLAN.md §5.2, §6.4). User-facing (session-auth). Keeps
 * N8N_WEBHOOK_BASE + the shared secret server-side and forwards the chip action
 * to its n8n webhook: POST `${N8N_WEBHOOK_BASE}/<action>` with x-webhook-secret.
 *
 * The webhooks themselves are built in n8n; until N8N_WEBHOOK_BASE is set this
 * returns `configured: false` so the UI can show a friendly "not wired yet" note.
 */
const ACTIONS = new Set([
  "draft-x-post",
  "competitor-digest",
  "brief-last-call",
  "demo-followup",
  "trial-config",
  "weekly-review",
]);

export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let action: unknown;
  try {
    ({ action } = await req.json());
  } catch {
    return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
  }
  if (typeof action !== "string" || !ACTIONS.has(action)) {
    return NextResponse.json({ error: "unknown action" }, { status: 400 });
  }

  const base = process.env.N8N_WEBHOOK_BASE;
  if (!base) {
    return NextResponse.json({ configured: false });
  }

  const url = `${base.replace(/\/$/, "")}/${action}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25_000);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-webhook-secret": process.env.N8N_WEBHOOK_SECRET ?? "",
      },
      body: JSON.stringify({ action, at: new Date().toISOString() }),
      signal: controller.signal,
    });
    const text = await res.text();
    if (!res.ok) {
      return NextResponse.json(
        { configured: true, ok: false, status: res.status, detail: text.slice(0, 500) },
        { status: 502 },
      );
    }
    return NextResponse.json({ configured: true, ok: true, result: text.slice(0, 1000) });
  } catch (err) {
    return NextResponse.json(
      {
        configured: true,
        ok: false,
        error: err instanceof Error ? err.message : "webhook call failed",
      },
      { status: 502 },
    );
  } finally {
    clearTimeout(timeout);
  }
}
