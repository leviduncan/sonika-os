"use client";

import { useState, type ReactNode } from "react";

/**
 * Responsive switch (PLAN.md §5 Mobile). Desktop/tablet (lg+) always shows the
 * full bento. Narrow screens show the condensed Today view, with a toggle to
 * reveal the full grid if wanted. Each subtree renders once; visibility is CSS.
 */
export function DashboardShell({ today, full }: { today: ReactNode; full: ReactNode }) {
  const [showFull, setShowFull] = useState(false);

  return (
    <>
      {/* mobile-only toggle */}
      <div className="mb-3 flex justify-end lg:hidden">
        <button
          type="button"
          onClick={() => setShowFull((v) => !v)}
          className="rounded-lg border border-line px-3 py-1.5 font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[0.1em] text-sub transition hover:border-faint hover:text-text"
        >
          {showFull ? "Today view" : "Full grid"}
        </button>
      </div>

      {/* Today: visible on mobile unless toggled to full; never on lg */}
      <div className={`${showFull ? "hidden" : "block"} lg:hidden`}>{today}</div>

      {/* Full bento: always on lg; on mobile only when toggled */}
      <div className={`${showFull ? "block" : "hidden"} lg:block`}>{full}</div>
    </>
  );
}
