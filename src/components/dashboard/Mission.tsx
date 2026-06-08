import { Label, Bar } from "./primitives";
import { sprintProgress, nowMs } from "@/lib/sprint";

// North Star / Mission (PLAN.md §5.3). Server-rendered: the day counter only
// changes daily, so per-second ticking isn't needed here (the top bar handles
// the live seconds). Recomputes on each request.
export function Mission({ targetISO }: { targetISO: string }) {
  const { daysLeft, elapsed, total, pct } = sprintProgress(targetISO, nowMs());

  return (
    <div
      className="panel span-4 flex flex-col justify-between"
      style={{
        animationDelay: "80ms",
        minHeight: 230,
        background: "linear-gradient(160deg, var(--panel) 0%, #17140d 140%)",
      }}
    >
      <div>
        <Label>North Star · 90-Day Sprint</Label>
        <div className="font-[family-name:var(--font-body)] text-[15px] leading-snug text-sub">
          Land Sonika&apos;s <span className="font-semibold text-text">first paying agency</span>
        </div>
      </div>
      <div>
        <div className="flex items-baseline gap-2.5">
          <span className="font-[family-name:var(--font-display)] text-[72px] font-extrabold leading-[0.9] tracking-[-0.03em] text-amber">
            {daysLeft}
          </span>
          <span className="font-[family-name:var(--font-mono)] text-[12px] tracking-[0.1em] text-faint">
            DAYS
            <br />
            LEFT
          </span>
        </div>
        <div className="mb-1.5 mt-4 flex justify-between font-[family-name:var(--font-mono)] text-[9.5px] text-faint">
          <span>
            DAY {elapsed} / {total}
          </span>
          <span>{pct}% ELAPSED</span>
        </div>
        <Bar pct={pct} />
      </div>
    </div>
  );
}
