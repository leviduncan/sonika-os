"use client";

import { useState } from "react";
import { Label } from "./primitives";
import type { Intel, IntelCategory } from "@/lib/database.types";

const TABS: { key: IntelCategory; label: string }[] = [
  { key: "competitors", label: "Competitors" },
  { key: "x_signals", label: "X Signals" },
  { key: "top_comments", label: "Top Comments" },
  { key: "trends", label: "Trends" },
];

// Content Intelligence (PLAN.md §5.8). Reads `intel` live, tabbed by category.
export function ContentIntel({ intelByCategory }: { intelByCategory: Record<IntelCategory, Intel[]> }) {
  const [tab, setTab] = useState<IntelCategory>("competitors");
  const items = intelByCategory[tab] ?? [];

  return (
    <div className="panel span-8" style={{ animationDelay: "320ms" }}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label accent="var(--cyan)">Content Intelligence · Fuel</Label>
        <div className="flex gap-1">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className="tab"
              style={{
                color: tab === t.key ? "var(--bg)" : "var(--sub)",
                background: tab === t.key ? "var(--cyan)" : "transparent",
                borderColor: tab === t.key ? "var(--cyan)" : "var(--line)",
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-1 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((it, i) => (
          <div key={it.id} className="intel-card" style={{ animationDelay: `${i * 60}ms` }}>
            {it.tag && (
              <span
                className="self-start rounded-full px-[7px] py-0.5 font-[family-name:var(--font-mono)] text-[8.5px] uppercase tracking-[0.1em] text-cyan"
                style={{ background: "rgba(99,184,203,0.12)" }}
              >
                {it.tag}
              </span>
            )}
            {it.source && (
              <div className="mt-2.5 font-[family-name:var(--font-body)] text-[12.5px] font-semibold text-text">
                {it.source}
              </div>
            )}
            <div className="mt-[3px] font-[family-name:var(--font-body)] text-[12px] leading-snug text-sub">
              {it.body}
            </div>
          </div>
        ))}
        {items.length === 0 && (
          <div className="col-span-full py-6 text-center font-[family-name:var(--font-mono)] text-[11px] text-faint">
            No items yet · auto-pulled via n8n in Phase 4
          </div>
        )}
      </div>

      <div className="mt-3 font-[family-name:var(--font-mono)] text-[9px] tracking-[0.06em] text-faint">
        ↻ AUTO-PULLED VIA n8n · PLACEHOLDER DATA UNTIL PHASE 4
      </div>
    </div>
  );
}
