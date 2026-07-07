import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { SPRINT_TARGET_ISO } from "@/lib/sprint";

/**
 * Settings key/value store (PLAN-v2 §3). Config that shouldn't be hardcoded —
 * the sprint target date and the Flywheel copy — lives here. Reads fall back to
 * env vars / hardcoded defaults, so a missing row (or an unreachable DB) never
 * breaks the dashboard.
 */

export type FlywheelCopy = {
  steps: string[];
  visionLead: string;
  visionAccent: string;
};

// Hardcoded fallbacks — mirror the original prototype copy (Flywheel.tsx).
const FLYWHEEL_FALLBACK: FlywheelCopy = {
  steps: [
    "Build a great white-label product",
    "Agencies win with their clients",
    "Agencies show the results",
    "More agencies join",
  ],
  visionLead: "The operating layer for",
  visionAccent: "every agency's AI voice offering.",
};

/** All settings as a flat map. Returns {} on any error (fallbacks then apply). */
export async function getSettings(
  supabase: SupabaseClient<Database>,
): Promise<Record<string, string>> {
  const { data } = await supabase.from("settings").select("key, value");
  const out: Record<string, string> = {};
  for (const row of data ?? []) out[row.key] = row.value;
  return out;
}

/** Sprint target ISO: settings → SPRINT_TARGET_DATE env → hardcoded default. */
export function resolveSprintTargetISO(settings: Record<string, string>): string {
  return settings.sprint_target_date || SPRINT_TARGET_ISO;
}

/** Flywheel copy: settings → hardcoded fallback (parsed defensively). */
export function resolveFlywheelCopy(settings: Record<string, string>): FlywheelCopy {
  let steps = FLYWHEEL_FALLBACK.steps;
  if (settings.flywheel_steps) {
    try {
      const parsed = JSON.parse(settings.flywheel_steps);
      if (Array.isArray(parsed) && parsed.every((s) => typeof s === "string") && parsed.length) {
        steps = parsed;
      }
    } catch {
      // keep fallback
    }
  }
  return {
    steps,
    visionLead: settings.flywheel_vision_lead || FLYWHEEL_FALLBACK.visionLead,
    visionAccent: settings.flywheel_vision_accent || FLYWHEEL_FALLBACK.visionAccent,
  };
}
