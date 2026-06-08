import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";

/**
 * Service-role Supabase client for SERVER-ONLY machine code (API routes invoked
 * by n8n). Bypasses RLS — never import this into a Client Component, and never
 * expose SUPABASE_SERVICE_ROLE_KEY to the browser (PLAN.md §1).
 *
 * Use this only in route handlers that authenticate the caller via the shared
 * N8N_WEBHOOK_SECRET, not via a user session.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY (server env).",
    );
  }
  return createSupabaseClient<Database>(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
