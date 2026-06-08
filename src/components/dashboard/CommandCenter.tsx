"use client";

import { useMemo, useState } from "react";
import { Label, Bar } from "./primitives";
import { createClient } from "@/lib/supabase/client";
import { toast } from "@/components/ui/toast";
import type { Goal, GoalHorizon } from "@/lib/database.types";

const TABS: { key: GoalHorizon; label: string }[] = [
  { key: "week", label: "Week" },
  { key: "month", label: "Month" },
  { key: "quarter", label: "Quarter" },
];

// Command Center cascade (PLAN.md §5.5). Reads goals live from Supabase.
// Phase 2: checkbox toggles are local/ephemeral. Phase 3 swaps these for
// Supabase writes (update goals.done) — see the TODO in `toggle`.
export function CommandCenter({
  goalsByHorizon,
}: {
  goalsByHorizon: Record<GoalHorizon, Goal[]>;
}) {
  const supabase = useMemo(() => createClient(), []);
  const [tab, setTab] = useState<GoalHorizon>("week");
  const [data, setData] = useState(goalsByHorizon);

  const items = data[tab] ?? [];
  const done = items.filter((i) => i.done).length;
  const pct = items.length ? Math.round((done / items.length) * 100) : 0;

  // Optimistic flip of a goal within the active tab; `flip` is its own inverse
  // so we reuse it to revert on a failed write.
  const flip = (horizon: GoalHorizon, id: string) =>
    setData((prev) => ({
      ...prev,
      [horizon]: prev[horizon].map((it) => (it.id === id ? { ...it, done: !it.done } : it)),
    }));

  const toggle = async (id: string) => {
    const goal = data[tab].find((g) => g.id === id);
    if (!goal) return;
    const horizon = tab;
    flip(horizon, id);
    const { error } = await supabase.from("goals").update({ done: !goal.done }).eq("id", id);
    if (error) {
      flip(horizon, id); // revert
      toast(`Couldn't save goal: ${error.message}`, "error");
    }
  };

  return (
    <div className="panel span-5" style={{ animationDelay: "200ms", minHeight: 250 }}>
      <div className="flex items-center justify-between">
        <Label>Command Center</Label>
        <div className="flex gap-1">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className="tab"
              style={{
                color: tab === t.key ? "var(--bg)" : "var(--sub)",
                background: tab === t.key ? "var(--amber)" : "transparent",
                borderColor: tab === t.key ? "var(--amber)" : "var(--line)",
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="my-1 mb-3 flex items-baseline gap-2">
        <span className="font-[family-name:var(--font-display)] text-[28px] font-bold text-text">
          {pct}%
        </span>
        <span className="font-[family-name:var(--font-mono)] text-[10px] text-faint">
          {done}/{items.length} DONE THIS {tab.toUpperCase()}
        </span>
      </div>
      <Bar pct={pct} />

      <div className="mt-3.5 flex flex-col gap-0.5">
        {items.map((it) => (
          <button key={it.id} type="button" onClick={() => toggle(it.id)} className="goal">
            <span
              className="check"
              style={{
                borderColor: it.done ? "var(--green)" : "var(--line)",
                background: it.done ? "var(--green-dim)" : "transparent",
              }}
            >
              {it.done && <span className="text-[11px] text-green">✓</span>}
            </span>
            <span
              className="font-[family-name:var(--font-body)] text-[13.5px]"
              style={{
                color: it.done ? "var(--faint)" : "var(--text)",
                textDecoration: it.done ? "line-through" : "none",
              }}
            >
              {it.text}
            </span>
          </button>
        ))}
        {items.length === 0 && (
          <div className="py-5 text-center font-[family-name:var(--font-mono)] text-[11px] text-faint">
            No goals for this horizon
          </div>
        )}
      </div>
    </div>
  );
}
