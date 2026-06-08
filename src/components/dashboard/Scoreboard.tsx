import { Label, Bar, Dot, MiniWave, STATUS_COLOR } from "./primitives";
import type { Metric } from "@/lib/database.types";

// Sparkline shapes lifted from the prototype, keyed by metric. Falls back to a
// gentle rising pattern for any metric without a hand-tuned wave.
const WAVES: Record<string, number[]> = {
  paying_agencies: [20, 30, 25, 40, 35, 55, 45, 60],
  demos_booked: [10, 25, 20, 40, 30, 55, 50, 70],
  trials_live: [15, 20, 18, 30, 28, 35, 30, 42],
  mrr: [5, 8, 6, 12, 10, 18, 15, 22],
  bip_posts: [30, 45, 40, 60, 55, 75, 70, 90],
  qualified_leads: [25, 40, 35, 55, 60, 70, 80, 95],
};
const DEFAULT_WAVE = [20, 30, 28, 45, 40, 60, 55, 75];

function Tile({ m, delay }: { m: Metric; delay: number }) {
  const value = Number(m.value);
  const target = Number(m.target);
  const pct = target > 0 ? Math.min(100, Math.round((value / target) * 100)) : 0;
  const sColor = STATUS_COLOR[m.status] ?? "var(--amber)";

  return (
    <div
      className="tile"
      style={{
        animationDelay: `${delay}ms`,
        border: m.hero ? "1px solid rgba(255,176,32,0.3)" : "1px solid var(--line-soft)",
        background: m.hero ? "var(--amber-dim)" : "var(--panel2)",
      }}
    >
      <div className="flex items-start justify-between">
        <span className="max-w-[70%] font-[family-name:var(--font-mono)] text-[9.5px] uppercase leading-tight tracking-[0.08em] text-sub">
          {m.label}
        </span>
        <Dot status={m.status} />
      </div>
      <div className="mt-2.5 flex items-end justify-between">
        <div className="flex items-baseline gap-1">
          <span
            className="font-[family-name:var(--font-display)] text-[38px] font-extrabold leading-[0.85] tracking-[-0.03em]"
            style={{ color: m.hero ? "var(--amber)" : "var(--text)" }}
          >
            {m.unit}
            {value}
          </span>
          <span className="font-[family-name:var(--font-mono)] text-[12px] text-faint">
            / {m.unit}
            {target}
          </span>
        </div>
        <MiniWave heights={WAVES[m.key] ?? DEFAULT_WAVE} color={sColor} />
      </div>
      <div className="mt-3">
        <Bar pct={pct} color={sColor} />
      </div>
    </div>
  );
}

export function Scoreboard({ metrics }: { metrics: Metric[] }) {
  return (
    <div className="panel span-8" style={{ animationDelay: "120ms" }}>
      <Label>Scoreboard · Leading Indicators</Label>
      <div className="tilegrid">
        {metrics.map((m, i) => (
          <Tile key={m.id} m={m} delay={160 + i * 40} />
        ))}
      </div>
    </div>
  );
}
