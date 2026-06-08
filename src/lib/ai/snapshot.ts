import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";

/**
 * Builds the live dashboard snapshot that gets appended to each advisor's
 * system prompt (PLAN.md §3): current metrics, this week's goals, open decisions.
 * Plain text, compact, deterministic — easy for the model to read.
 */
export async function buildSnapshot(
  supabase: SupabaseClient<Database>,
): Promise<string> {
  const [metricsRes, goalsRes, decisionsRes] = await Promise.all([
    supabase.from("metrics").select("*").order("sort_order"),
    supabase.from("goals").select("*").eq("horizon", "week").order("sort_order"),
    supabase.from("decisions").select("*").eq("status", "open").order("sort_order"),
  ]);

  const metrics = metricsRes.data ?? [];
  const goals = goalsRes.data ?? [];
  const decisions = decisionsRes.data ?? [];

  const metricLines = metrics.length
    ? metrics
        .map(
          (m) =>
            `- ${m.label}: ${m.unit}${m.value} / ${m.unit}${m.target} (${m.status})`,
        )
        .join("\n")
    : "- (no metrics)";

  const goalLines = goals.length
    ? goals.map((g) => `- [${g.done ? "x" : " "}] ${g.text}`).join("\n")
    : "- (no goals set for this week)";

  const decisionLines = decisions.length
    ? decisions
        .map((d) => `- (${d.priority}) ${d.title}${d.note ? ` — ${d.note}` : ""}`)
        .join("\n")
    : "- (no open decisions)";

  return [
    "## Live dashboard snapshot",
    "",
    "### Scoreboard (current / target)",
    metricLines,
    "",
    "### This week's goals",
    goalLines,
    "",
    "### Open decisions",
    decisionLines,
  ].join("\n");
}
