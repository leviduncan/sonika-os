"use client";

import { useMemo, useState } from "react";
import { Label, Dot } from "./primitives";
import { createClient } from "@/lib/supabase/client";
import { toast } from "@/components/ui/toast";
import type { Decision } from "@/lib/database.types";

// Decisions / IDS queue (PLAN.md §5.7). Reads `decisions` (status='open') live.
// Phase 2: reorder + Solved mutate local state only. Phase 3 persists order
// (sort_order) and status to Supabase.
export function Decisions({ decisions }: { decisions: Decision[] }) {
  const supabase = useMemo(() => createClient(), []);
  const [list, setList] = useState(decisions);

  const move = async (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= list.length) return;

    const prev = list;
    // Swap, then renumber sequentially so sort_order stays 1..n.
    const swapped = [...list];
    [swapped[i], swapped[j]] = [swapped[j], swapped[i]];
    const renumbered = swapped.map((d, idx) => ({ ...d, sort_order: idx + 1 }));
    setList(renumbered);

    // Only positions i and j changed sort_order — persist those two.
    const a = renumbered[i];
    const b = renumbered[j];
    const [ra, rb] = await Promise.all([
      supabase.from("decisions").update({ sort_order: a.sort_order }).eq("id", a.id),
      supabase.from("decisions").update({ sort_order: b.sort_order }).eq("id", b.id),
    ]);
    if (ra.error || rb.error) {
      setList(prev); // revert
      toast("Couldn't reorder decisions", "error");
    }
  };

  const solve = async (id: string) => {
    const prev = list;
    setList((l) => l.filter((d) => d.id !== id));
    const { error } = await supabase.from("decisions").update({ status: "solved" }).eq("id", id);
    if (error) {
      setList(prev); // revert
      toast(`Couldn't mark solved: ${error.message}`, "error");
    }
  };

  return (
    <div className="panel span-3" style={{ animationDelay: "280ms", minHeight: 250 }}>
      <Label accent="var(--red)">Decisions · Identify · Solve</Label>
      <div className="flex flex-col gap-2">
        {list.map((d, i) => (
          <div key={d.id} className="qitem">
            <div className="mb-1 flex items-center gap-[7px]">
              <Dot status={d.priority} />
              <span className="font-[family-name:var(--font-body)] text-[12.5px] font-medium leading-tight text-text">
                {d.title}
              </span>
            </div>
            {d.note && (
              <div className="mb-[7px] ml-3.5 font-[family-name:var(--font-mono)] text-[9.5px] text-faint">
                {d.note}
              </div>
            )}
            <div className="ml-3.5 flex gap-[5px]">
              <button type="button" onClick={() => move(i, -1)} className="arrow">
                ↑
              </button>
              <button type="button" onClick={() => move(i, 1)} className="arrow">
                ↓
              </button>
              <button
                type="button"
                onClick={() => solve(d.id)}
                className="mini ml-auto"
                style={{ color: "var(--green)", borderColor: "rgba(95,212,154,0.3)" }}
              >
                Solved
              </button>
            </div>
          </div>
        ))}
        {list.length === 0 && (
          <div className="py-5 text-center font-[family-name:var(--font-mono)] text-[11px] text-faint">
            All clear ✓
          </div>
        )}
      </div>
    </div>
  );
}
