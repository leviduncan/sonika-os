"use client";

import { useState } from "react";
import { Panel } from "./primitives";
import { toast } from "@/components/ui/toast";

// Launchpad (PLAN.md §5.2, §6.4). Each chip POSTs to /api/launchpad, which
// forwards to the matching n8n webhook (server-side, secret kept off the client).
const ACTIONS: { key: string; label: string }[] = [
  { key: "draft-x-post", label: "Draft today's X post" },
  { key: "competitor-digest", label: "Pull competitor digest" },
  { key: "brief-last-call", label: "Brief me on last advisor call" },
  { key: "demo-followup", label: "Generate demo follow-up" },
  { key: "trial-config", label: "Spin up trial config" },
  { key: "weekly-review", label: "Weekly review pack" },
];

export function Launchpad() {
  const [busy, setBusy] = useState<string | null>(null);

  const fire = async (key: string, label: string) => {
    if (busy) return;
    setBusy(key);
    try {
      const res = await fetch("/api/launchpad", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: key }),
      });
      const data = await res.json();
      if (data.configured === false) {
        toast("Launchpad webhooks aren't wired in n8n yet", "info");
      } else if (res.ok && data.ok) {
        toast(`Sent: ${label}`, "success");
      } else {
        toast(`Failed: ${label}`, "error");
      }
    } catch {
      toast(`Failed: ${label}`, "error");
    } finally {
      setBusy(null);
    }
  };

  return (
    <Panel span={12} delay={40} style={{ padding: "14px 18px" }}>
      <div className="flex flex-wrap items-center gap-3.5">
        <span className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[0.16em] text-faint">
          Launchpad
        </span>
        <div className="h-4 w-px bg-line" />
        <div className="flex flex-wrap gap-2">
          {ACTIONS.map((a) => (
            <button
              key={a.key}
              type="button"
              className="skillbtn"
              disabled={busy !== null}
              onClick={() => void fire(a.key, a.label)}
              style={busy === a.key ? { borderColor: "var(--amber)", color: "var(--amber)" } : undefined}
            >
              <span className="mr-[7px] text-amber">▸</span>
              {busy === a.key ? "Sending…" : a.label}
            </button>
          ))}
        </div>
      </div>
    </Panel>
  );
}
