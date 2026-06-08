"use client";

import { useMemo, useState } from "react";
import { Label } from "./primitives";
import { createClient } from "@/lib/supabase/client";
import { toast } from "@/components/ui/toast";
import type {
  Persona,
  Priority,
  Recommendation,
  RecommendationStatus,
} from "@/lib/database.types";

const PERSONA: Record<Persona, { name: string; role: string; color: string }> = {
  bryce: { name: "Bryce", role: "Strategy", color: "var(--amber)" },
  michelle: { name: "Michelle", role: "Marketing", color: "var(--cyan)" },
  stacy: { name: "Stacy", role: "Chief of Staff", color: "var(--green)" },
};

const PRIORITY_COLOR: Record<Priority, string> = {
  high: "var(--red)",
  medium: "var(--amber)",
  low: "var(--sub)",
};

type CardState = Recommendation & { localStatus: "new" | "tracked" | "dismissed" };

// Company Brain (PLAN.md §5.6). Reads `recommendations` (status='new') live.
// Phase 2: Track/Dismiss update local state only. Phase 3 persists via
// supabase.from('recommendations').update({ status }).eq('id', id).
export function CompanyBrain({ recommendations }: { recommendations: Recommendation[] }) {
  const supabase = useMemo(() => createClient(), []);
  const [cards, setCards] = useState<CardState[]>(
    recommendations.map((r) => ({ ...r, localStatus: "new" })),
  );

  const setLocal = (id: string, localStatus: CardState["localStatus"]) =>
    setCards((prev) => prev.map((c) => (c.id === id ? { ...c, localStatus } : c)));

  const act = async (id: string, status: Extract<RecommendationStatus, "tracked" | "dismissed">) => {
    setLocal(id, status);
    const { error } = await supabase.from("recommendations").update({ status }).eq("id", id);
    if (error) {
      setLocal(id, "new"); // revert
      toast(`Couldn't update card: ${error.message}`, "error");
    } else if (status === "tracked") {
      toast("Tracked — added to the brain", "success");
    }
  };

  return (
    <div className="panel span-4" style={{ animationDelay: "240ms", minHeight: 250 }}>
      <Label accent="var(--cyan)">Company Brain · AI Team Pushed</Label>
      <div className="flex flex-col gap-2.5">
        {cards.map((c) => {
          const p = PERSONA[c.persona];
          return (
            <div
              key={c.id}
              className="rounded-[10px] p-3"
              style={{
                background: "var(--panel2)",
                border: "1px solid var(--line-soft)",
                opacity: c.localStatus === "dismissed" ? 0.4 : 1,
              }}
            >
              <div className="mb-[7px] flex items-center gap-2">
                <span
                  className="flex h-[22px] w-[22px] items-center justify-center rounded-md font-[family-name:var(--font-display)] text-[12px] font-extrabold"
                  style={{ background: p.color, color: "var(--bg)" }}
                >
                  {p.name[0]}
                </span>
                <span className="font-[family-name:var(--font-body)] text-[13px] font-semibold text-text">
                  {p.name}
                </span>
                <span className="font-[family-name:var(--font-mono)] text-[9px] uppercase tracking-[0.08em] text-faint">
                  {p.role}
                </span>
                {c.priority && (
                  <span
                    className="rounded-full px-1.5 py-[1px] font-[family-name:var(--font-mono)] text-[8.5px] uppercase tracking-[0.06em]"
                    style={{
                      color: PRIORITY_COLOR[c.priority],
                      border: `1px solid ${PRIORITY_COLOR[c.priority]}`,
                    }}
                  >
                    {c.priority}
                  </span>
                )}
                {c.localStatus === "tracked" && (
                  <span className="ml-auto font-[family-name:var(--font-mono)] text-[9px] text-green">
                    ✓ TRACKED
                  </span>
                )}
              </div>
              <div className="font-[family-name:var(--font-body)] text-[12.5px] leading-snug text-sub">
                {c.body}
              </div>
              {c.localStatus === "new" && (
                <div className="mt-2.5 flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => act(c.id, "tracked")}
                    className="mini"
                    style={{ color: "var(--green)", borderColor: "rgba(95,212,154,0.3)" }}
                  >
                    Track it
                  </button>
                  <button
                    type="button"
                    onClick={() => act(c.id, "dismissed")}
                    className="mini"
                    style={{ color: "var(--faint)", borderColor: "var(--line)" }}
                  >
                    Dismiss
                  </button>
                </div>
              )}
            </div>
          );
        })}
        {cards.length === 0 && (
          <div className="py-5 text-center font-[family-name:var(--font-mono)] text-[11px] text-faint">
            No new recommendations
          </div>
        )}
      </div>
    </div>
  );
}
