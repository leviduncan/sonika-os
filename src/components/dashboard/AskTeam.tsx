"use client";

import { useRef, useState } from "react";
import { Label } from "./primitives";
import { toast } from "@/components/ui/toast";
import type { Persona } from "@/lib/database.types";

type Turn = { role: "user" | "assistant"; content: string };
type PersonaState = { threadId: string | null; turns: Turn[]; pending: boolean };

const PERSONA: Record<Persona, { name: string; role: string; color: string }> = {
  bryce: { name: "Bryce", role: "Strategy", color: "var(--amber)" },
  michelle: { name: "Michelle", role: "Marketing", color: "var(--cyan)" },
  stacy: { name: "Stacy", role: "Chief of Staff", color: "var(--green)" },
};
const ORDER: Persona[] = ["bryce", "michelle", "stacy"];

// Ask the Team (PLAN.md §3 Level 2, §5.9). Live advisor chat backed by `messages`.
// All three personas run through the same /api/ask route.
export function AskTeam({ initial }: { initial: Record<Persona, PersonaState> }) {
  const [tab, setTab] = useState<Persona>("bryce");
  const [state, setState] = useState(initial);
  const [draft, setDraft] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  const current = state[tab];
  const meta = PERSONA[tab];

  const scrollToBottom = () => {
    requestAnimationFrame(() => {
      const el = scrollRef.current;
      if (el) el.scrollTop = el.scrollHeight;
    });
  };

  const send = async () => {
    const text = draft.trim();
    if (!text || state[tab].pending) return;
    const persona = tab;
    setDraft("");
    setState((s) => ({
      ...s,
      [persona]: {
        ...s[persona],
        turns: [...s[persona].turns, { role: "user", content: text }],
        pending: true,
      },
    }));
    scrollToBottom();

    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ persona, message: text, thread_id: state[persona].threadId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "request failed");
      setState((s) => ({
        ...s,
        [persona]: {
          threadId: data.thread_id,
          turns: [...s[persona].turns, { role: "assistant", content: data.reply }],
          pending: false,
        },
      }));
      if (data.warning) toast(data.warning, "error");
      scrollToBottom();
    } catch (err) {
      setState((s) => ({ ...s, [persona]: { ...s[persona], pending: false } }));
      toast(
        `Couldn't reach ${PERSONA[persona].name}: ${err instanceof Error ? err.message : "error"}`,
        "error",
      );
    }
  };

  return (
    <div className="panel span-12" style={{ animationDelay: "400ms" }}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label accent={meta.color}>Ask the Team · Live Advisors</Label>
        <div className="flex gap-1">
          {ORDER.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setTab(p)}
              className="tab"
              style={{
                color: tab === p ? "var(--bg)" : "var(--sub)",
                background: tab === p ? PERSONA[p].color : "transparent",
                borderColor: tab === p ? PERSONA[p].color : "var(--line)",
              }}
            >
              {PERSONA[p].name}
            </button>
          ))}
        </div>
      </div>

      {/* thread */}
      <div
        ref={scrollRef}
        className="mt-2 flex max-h-[320px] min-h-[140px] flex-col gap-2.5 overflow-y-auto pr-1"
      >
        {current.turns.length === 0 && !current.pending && (
          <div className="py-8 text-center font-[family-name:var(--font-mono)] text-[11px] text-faint">
            Ask {meta.name} ({meta.role}) anything — they see your live dashboard.
          </div>
        )}
        {current.turns.map((t, i) => (
          <div
            key={i}
            className={`flex ${t.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className="max-w-[78%] whitespace-pre-wrap rounded-xl px-3.5 py-2.5 font-[family-name:var(--font-body)] text-[13px] leading-relaxed"
              style={
                t.role === "user"
                  ? { background: "var(--panel2)", border: "1px solid var(--line)", color: "var(--text)" }
                  : { background: "transparent", border: `1px solid ${meta.color}`, color: "var(--sub)" }
              }
            >
              {t.role === "assistant" && (
                <span
                  className="mb-1 block font-[family-name:var(--font-mono)] text-[9px] uppercase tracking-[0.1em]"
                  style={{ color: meta.color }}
                >
                  {meta.name}
                </span>
              )}
              {t.content}
            </div>
          </div>
        ))}
        {current.pending && (
          <div className="flex justify-start">
            <div
              className="rounded-xl px-3.5 py-2.5 font-[family-name:var(--font-mono)] text-[11px]"
              style={{ border: `1px solid ${meta.color}`, color: meta.color }}
            >
              {meta.name} is thinking…
            </div>
          </div>
        )}
      </div>

      {/* input */}
      <div className="mt-3 flex items-end gap-2">
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void send();
            }
          }}
          rows={1}
          placeholder={`Ask ${meta.name}…  (Enter to send, Shift+Enter for newline)`}
          className="min-h-[42px] flex-1 resize-none rounded-lg border border-line-soft bg-panel2 px-3 py-2.5 font-[family-name:var(--font-body)] text-[13px] text-text outline-none focus:border-faint"
        />
        <button
          type="button"
          onClick={() => void send()}
          disabled={current.pending || draft.trim() === ""}
          className="rounded-lg px-4 py-2.5 font-[family-name:var(--font-mono)] text-[10px] font-bold uppercase tracking-[0.1em] text-bg transition disabled:opacity-40"
          style={{ background: meta.color }}
        >
          Send
        </button>
      </div>
    </div>
  );
}
