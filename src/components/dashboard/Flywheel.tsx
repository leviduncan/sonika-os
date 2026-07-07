import { Label } from "./primitives";

// Flywheel / Vision (PLAN.md §5.10; PLAN-v2 §3). One-page strategy. Copy now
// comes from the `settings` table (resolveFlywheelCopy); these constants are the
// fallback used when props aren't passed.
const FLY = [
  "Build a great white-label product",
  "Agencies win with their clients",
  "Agencies show the results",
  "More agencies join",
];
const VISION_LEAD = "The operating layer for";
const VISION_ACCENT = "every agency's AI voice offering.";

export function Flywheel({
  steps = FLY,
  visionLead = VISION_LEAD,
  visionAccent = VISION_ACCENT,
}: {
  steps?: string[];
  visionLead?: string;
  visionAccent?: string;
} = {}) {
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
        {steps.map((f, i) => (
          <div key={f} className="flex items-center gap-2.5">
            <span
              className="flex h-[18px] w-[18px] flex-shrink-0 items-center justify-center rounded-full font-[family-name:var(--font-mono)] text-[10px] text-green"
              style={{ border: "1px solid rgba(95,212,154,0.35)" }}
            >
              {i + 1}
            </span>
            <span className="font-[family-name:var(--font-body)] text-[12.5px] text-sub">{f}</span>
            {i < steps.length - 1 && <span className="ml-auto text-faint">↓</span>}
          </div>
        ))}
      </div>
      <div className="mt-3.5 border-t border-line-soft pt-3.5">
        <div className="mb-1.5 font-[family-name:var(--font-mono)] text-[9px] uppercase tracking-[0.12em] text-faint">
          Vision
        </div>
        <div className="font-[family-name:var(--font-display)] text-[15px] font-semibold leading-snug tracking-[-0.01em] text-text">
          {visionLead}{" "}
          <span className="text-amber">{visionAccent}</span>
        </div>
      </div>
    </div>
  );
}
