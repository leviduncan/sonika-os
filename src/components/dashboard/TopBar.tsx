"use client";

import { useEffect, useState } from "react";
import { countdownFrom } from "@/lib/sprint";

// Live clock + T-minus countdown (PLAN.md §5.1). `now` starts null so the
// server render and first client render match (placeholders), then the timer
// ticks once mounted — avoids hydration mismatch on time values.
export function TopBar({ targetISO }: { targetISO: string }) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    // Seed the first value off the effect body (rAF, not a synchronous
    // setState in render/effect), then tick every second.
    const raf = requestAnimationFrame(() => setNow(Date.now()));
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      cancelAnimationFrame(raf);
      clearInterval(t);
    };
  }, []);

  const ready = now !== null;
  const { days, hours, minutes, seconds } = ready
    ? countdownFrom(targetISO, now)
    : { days: 0, hours: 0, minutes: 0, seconds: 0 };
  const clock = ready
    ? new Date(now).toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : "--:--:--";

  const segs: [string, number][] = [
    ["D", days],
    ["H", hours],
    ["M", minutes],
    ["S", seconds],
  ];

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 px-[2px] pb-[22px] pt-1">
      <div className="flex items-center gap-4">
        {/* animated waveform wordmark */}
        <div className="flex h-7 items-end gap-[2.5px]">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="wbar w-[3px] rounded bg-amber"
              style={{ animationDelay: `${i * 0.09}s` }}
            />
          ))}
        </div>
        <div>
          <div className="font-[family-name:var(--font-display)] text-2xl font-extrabold leading-none tracking-[-0.02em]">
            SONIKA<span className="text-amber"> OS</span>
          </div>
          <div className="mt-1 font-[family-name:var(--font-mono)] text-[9.5px] uppercase tracking-[0.22em] text-faint">
            Founder Cockpit · Build in Public
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3.5">
        <div className="flex items-center gap-2 font-[family-name:var(--font-mono)] text-[11px] text-sub">
          <span
            className="pulse"
            style={{
              width: 6,
              height: 6,
              borderRadius: "50%",
              background: "var(--green)",
              boxShadow: "0 0 8px var(--green)",
            }}
          />
          LIVE · {clock}
        </div>
        <div
          className="flex items-center gap-2.5 rounded-[10px] px-3.5 py-2"
          style={{ background: "var(--amber-dim)", border: "1px solid rgba(255,176,32,0.25)" }}
        >
          <span className="font-[family-name:var(--font-mono)] text-[9.5px] uppercase tracking-[0.14em] text-amber">
            T-minus
          </span>
          {segs.map(([lbl, v]) => (
            <span key={lbl} className="flex items-baseline gap-0.5">
              <span className="font-[family-name:var(--font-display)] text-[17px] font-bold text-text">
                {String(v).padStart(2, "0")}
              </span>
              <span className="font-[family-name:var(--font-mono)] text-[9px] text-faint">{lbl}</span>
            </span>
          ))}
        </div>
        <form action="/auth/signout" method="post">
          <button
            type="submit"
            title="Sign out"
            className="rounded-lg border border-line px-2.5 py-2 font-[family-name:var(--font-mono)] text-[9.5px] uppercase tracking-[0.1em] text-sub transition hover:border-faint hover:text-text"
          >
            Exit
          </button>
        </form>
      </div>
    </div>
  );
}
