import { timingSafeEqual } from "node:crypto";

/**
 * Shared-secret auth for machine-invoked API routes (n8n → Next.js).
 * The caller must send `x-webhook-secret: <N8N_WEBHOOK_SECRET>` (PLAN.md §1).
 * Returns true only on a constant-time match.
 */
export function checkWebhookSecret(req: Request): boolean {
  const expected = process.env.N8N_WEBHOOK_SECRET;
  if (!expected) return false; // fail closed if the secret isn't configured
  const provided = req.headers.get("x-webhook-secret") ?? "";

  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
