import type { CSSProperties, ReactNode } from "react";

/* Shared building blocks ported from SonikaOS.jsx. Server-safe (no hooks),
   so they can be used inside both server and client panels. Colors reference
   the CSS variables defined in globals.css. */

export const STATUS_COLOR: Record<string, string> = {
  on: "var(--green)",
  watch: "var(--amber)",
  off: "var(--red)",
};

export function Label({
  children,
  accent = "var(--amber)",
}: {
  children: ReactNode;
  accent?: string;
}) {
  return (
    <div className="mb-3.5 flex items-center gap-2">
      <span
        style={{
          width: 5,
          height: 5,
          borderRadius: 1,
          background: accent,
          boxShadow: `0 0 8px ${accent}`,
        }}
      />
      <span className="font-[family-name:var(--font-mono)] text-[10.5px] uppercase tracking-[0.16em] text-faint">
        {children}
      </span>
    </div>
  );
}

export function Panel({
  children,
  span = 12,
  delay = 0,
  className = "",
  style,
}: {
  children: ReactNode;
  span?: 3 | 4 | 5 | 8 | 12;
  delay?: number;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      className={`panel span-${span} ${className}`}
      style={{ animationDelay: `${delay}ms`, ...style }}
    >
      {children}
    </div>
  );
}

export function MiniWave({
  heights,
  color = "var(--amber)",
}: {
  heights: number[];
  color?: string;
}) {
  return (
    <div className="flex h-[22px] items-end gap-[2px]">
      {heights.map((h, i) => (
        <div
          key={i}
          style={{
            width: 3,
            height: `${h}%`,
            background: color,
            opacity: 0.45 + (i / heights.length) * 0.55,
            borderRadius: 1,
          }}
        />
      ))}
    </div>
  );
}

export function Dot({ status }: { status: string }) {
  const color = STATUS_COLOR[status] ?? "var(--faint)";
  return (
    <span
      style={{
        width: 7,
        height: 7,
        borderRadius: "50%",
        background: color,
        boxShadow: `0 0 7px ${color}`,
        flexShrink: 0,
      }}
    />
  );
}

export function Bar({ pct, color = "var(--amber)" }: { pct: number; color?: string }) {
  return (
    <div className="relative h-[5px] overflow-hidden rounded bg-black">
      <div
        className="barfill h-full rounded"
        style={{ width: `${Math.min(100, Math.max(0, pct))}%`, background: color }}
      />
    </div>
  );
}
