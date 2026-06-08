"use client";

import { useEffect, useState } from "react";

// Minimal toast: a module-level pub/sub + a Toaster mounted once in the layout.
// Reused by Phase 3 (write failures) and Phase 5 (launchpad results).

type Tone = "error" | "success" | "info";
type Toast = { id: number; message: string; tone: Tone };

let listeners: ((t: Toast) => void)[] = [];
let counter = 0;

export function toast(message: string, tone: Tone = "info") {
  counter += 1;
  const t: Toast = { id: counter, message, tone };
  listeners.forEach((l) => l(t));
}

const TONE: Record<Tone, { color: string; bg: string }> = {
  error: { color: "var(--red)", bg: "var(--red-dim)" },
  success: { color: "var(--green)", bg: "var(--green-dim)" },
  info: { color: "var(--cyan)", bg: "rgba(99,184,203,0.13)" },
};

export function Toaster() {
  const [items, setItems] = useState<Toast[]>([]);

  useEffect(() => {
    const on = (t: Toast) => {
      setItems((p) => [...p, t]);
      setTimeout(() => setItems((p) => p.filter((x) => x.id !== t.id)), 3200);
    };
    listeners.push(on);
    return () => {
      listeners = listeners.filter((l) => l !== on);
    };
  }, []);

  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-50 flex flex-col gap-2">
      {items.map((t) => (
        <div
          key={t.id}
          className="pointer-events-auto rounded-lg px-3.5 py-2.5 font-[family-name:var(--font-mono)] text-[11px] tracking-[0.02em] shadow-lg"
          style={{
            color: TONE[t.tone].color,
            background: TONE[t.tone].bg,
            border: `1px solid ${TONE[t.tone].color}`,
          }}
        >
          {t.message}
        </div>
      ))}
    </div>
  );
}
