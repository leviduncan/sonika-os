import { Label } from "./primitives";

// Flywheel / Vision (PLAN.md §5.10). Static one-page strategy.
const FLY = [
  "Build a great white-label product",
  "Agencies win with their clients",
  "Agencies show the results",
  "More agencies join",
];

export function Flywheel() {
  return (
    <div
      className="panel span-4 flex flex-col"
      style={{
        animationDelay: "360ms",
        background: "linear-gradient(160deg, var(--panel) 0%, #0d1411 150%)",
      }}
    >
      <Label accent="var(--green)">Flywheel · One-Page Strategy</Label>
      <div className="flex flex-1 flex-col gap-[7px]">
        {FLY.map((f, i) => (
          <div key={f} className="flex items-center gap-2.5">
            <span
              className="flex h-[18px] w-[18px] flex-shrink-0 items-center justify-center rounded-full font-[family-name:var(--font-mono)] text-[10px] text-green"
              style={{ border: "1px solid rgba(95,212,154,0.35)" }}
            >
              {i + 1}
            </span>
            <span className="font-[family-name:var(--font-body)] text-[12.5px] text-sub">{f}</span>
            {i < FLY.length - 1 && <span className="ml-auto text-faint">↓</span>}
          </div>
        ))}
      </div>
      <div className="mt-3.5 border-t border-line-soft pt-3.5">
        <div className="mb-1.5 font-[family-name:var(--font-mono)] text-[9px] uppercase tracking-[0.12em] text-faint">
          Vision
        </div>
        <div className="font-[family-name:var(--font-display)] text-[15px] font-semibold leading-snug tracking-[-0.01em] text-text">
          The operating layer for{" "}
          <span className="text-amber">every agency&apos;s AI voice offering.</span>
        </div>
      </div>
    </div>
  );
}
