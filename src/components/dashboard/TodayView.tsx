import { Label, Bar, Dot, STATUS_COLOR } from "./primitives";
import { Mission } from "./Mission";
import { CommandCenter } from "./CommandCenter";
import { CompanyBrain } from "./CompanyBrain";
import { Decisions } from "./Decisions";
import type {
  Decision,
  Goal,
  GoalHorizon,
  Metric,
  Recommendation,
} from "@/lib/database.types";

/**
 * Condensed mobile "Today" view (PLAN.md §5 Mobile). NOT just stacked panels —
 * a curated single-column focus surface: countdown, top-3 scoreboard numbers,
 * this week's goals, the newest Company Brain cards, and open decisions.
 * Reuses the interactive panels so writes still persist.
 */
export function TodayView({
  targetISO,
  metrics,
  goalsByHorizon,
  recommendations,
  decisions,
}: {
  targetISO: string;
  metrics: Metric[];
  goalsByHorizon: Record<GoalHorizon, Goal[]>;
  recommendations: Recommendation[];
  decisions: Decision[];
}) {
  const top3 = metrics.slice(0, 3);
  const newest3 = recommendations.slice(-3).reverse();

  return (
    <div className="flex flex-col gap-3.5">
      <Mission targetISO={targetISO} />

      {/* top-3 scoreboard numbers */}
      <div className="panel span-12">
        <Label>Today · Top Numbers</Label>
        <div className="flex flex-col gap-3">
          {top3.map((m) => {
            const value = Number(m.value);
            const target = Number(m.target);
            const pct = target > 0 ? Math.min(100, Math.round((value / target) * 100)) : 0;
            const color = STATUS_COLOR[m.status] ?? "var(--amber)";
            return (
              <div key={m.id}>
                <div className="mb-1.5 flex items-end justify-between">
                  <span className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[0.08em] text-sub">
                    {m.label}
                  </span>
                  <div className="flex items-baseline gap-1.5">
                    <span
                      className="font-[family-name:var(--font-display)] text-[26px] font-extrabold leading-none tracking-[-0.03em]"
                      style={{ color: m.hero ? "var(--amber)" : "var(--text)" }}
                    >
                      {m.unit}
                      {value}
                    </span>
                    <span className="font-[family-name:var(--font-mono)] text-[11px] text-faint">
                      / {m.unit}
                      {target}
                    </span>
                    <Dot status={m.status} />
                  </div>
                </div>
                <Bar pct={pct} color={color} />
              </div>
            );
          })}
        </div>
      </div>

      <CommandCenter goalsByHorizon={goalsByHorizon} />
      <CompanyBrain recommendations={newest3} />
      <Decisions decisions={decisions} />
    </div>
  );
}
