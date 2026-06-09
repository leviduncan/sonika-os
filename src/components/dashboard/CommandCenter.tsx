"use client";

import { useMemo, useState } from "react";
import { Label, Bar } from "./primitives";
import {
  IconButton,
  AddButton,
  Modal,
  ModalForm,
  Field,
  TextArea,
  SelectInput,
  nextSortOrder,
} from "./editing";
import { createClient } from "@/lib/supabase/client";
import { toast } from "@/components/ui/toast";
import type { Goal, GoalHorizon } from "@/lib/database.types";

const TABS: { key: GoalHorizon; label: string }[] = [
  { key: "week", label: "Week" },
  { key: "month", label: "Month" },
  { key: "quarter", label: "Quarter" },
];

// Command Center cascade (PLAN.md §5.5). Goals read live from Supabase and are
// fully editable here: complete (row click), add, edit, delete — all persisted
// via the browser client (RLS grants the authenticated user full CRUD).
export function CommandCenter({
  goalsByHorizon,
}: {
  goalsByHorizon: Record<GoalHorizon, Goal[]>;
}) {
  const supabase = useMemo(() => createClient(), []);
  const [tab, setTab] = useState<GoalHorizon>("week");
  // Flat list keeps cross-horizon edits (moving a goal between tabs) trivial.
  const [list, setList] = useState<Goal[]>(() =>
    [...goalsByHorizon.week, ...goalsByHorizon.month, ...goalsByHorizon.quarter].sort(
      (a, b) => a.sort_order - b.sort_order,
    ),
  );
  const [editing, setEditing] = useState<Goal | "new" | null>(null);
  const [text, setText] = useState("");
  const [horizon, setHorizon] = useState<GoalHorizon>("week");

  const items = list.filter((g) => g.horizon === tab);
  const done = items.filter((i) => i.done).length;
  const pct = items.length ? Math.round((done / items.length) * 100) : 0;

  const flip = (id: string) =>
    setList((prev) => prev.map((it) => (it.id === id ? { ...it, done: !it.done } : it)));

  const toggle = async (id: string) => {
    const goal = list.find((g) => g.id === id);
    if (!goal) return;
    flip(id);
    const { error } = await supabase.from("goals").update({ done: !goal.done }).eq("id", id);
    if (error) {
      flip(id); // revert
      toast(`Couldn't save goal: ${error.message}`, "error");
    }
  };

  const openNew = () => {
    setText("");
    setHorizon(tab);
    setEditing("new");
  };
  const openEdit = (g: Goal) => {
    setText(g.text);
    setHorizon(g.horizon);
    setEditing(g);
  };
  const close = () => setEditing(null);

  const save = async () => {
    const body = text.trim();
    if (!body) {
      toast("Goal text is required", "error");
      return;
    }
    if (editing === "new") {
      const prev = list;
      const sort_order = nextSortOrder(list);
      const { data, error } = await supabase
        .from("goals")
        .insert({ horizon, text: body, sort_order })
        .select()
        .single();
      if (error || !data) {
        toast(`Couldn't add goal: ${error?.message ?? "unknown error"}`, "error");
        return;
      }
      setList([...prev, data]);
      setTab(horizon); // jump to where it landed
      close();
      toast("Goal added", "success");
    } else if (editing) {
      const target = editing;
      const prev = list;
      setList((l) => l.map((g) => (g.id === target.id ? { ...g, text: body, horizon } : g)));
      const { error } = await supabase
        .from("goals")
        .update({ text: body, horizon })
        .eq("id", target.id);
      if (error) {
        setList(prev); // revert
        toast(`Couldn't save goal: ${error.message}`, "error");
        return;
      }
      close();
      toast("Goal updated", "success");
    }
  };

  const remove = async () => {
    if (editing === "new" || !editing) return;
    const target = editing;
    const prev = list;
    setList((l) => l.filter((g) => g.id !== target.id));
    close();
    const { error } = await supabase.from("goals").delete().eq("id", target.id);
    if (error) {
      setList(prev); // revert
      toast(`Couldn't delete goal: ${error.message}`, "error");
    } else {
      toast("Goal removed", "info");
    }
  };

  return (
    <div className="panel span-5" style={{ animationDelay: "200ms", minHeight: 250 }}>
      <div className="flex items-center justify-between">
        <Label>Command Center</Label>
        <div className="flex gap-1">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className="tab"
              style={{
                color: tab === t.key ? "var(--bg)" : "var(--sub)",
                background: tab === t.key ? "var(--amber)" : "transparent",
                borderColor: tab === t.key ? "var(--amber)" : "var(--line)",
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="my-1 mb-3 flex items-baseline gap-2">
        <span className="font-[family-name:var(--font-display)] text-[28px] font-bold text-text">
          {pct}%
        </span>
        <span className="font-[family-name:var(--font-mono)] text-[10px] text-faint">
          {done}/{items.length} DONE THIS {tab.toUpperCase()}
        </span>
      </div>
      <Bar pct={pct} />

      <div className="mt-3.5 flex flex-col gap-0.5">
        {items.map((it) => (
          <div key={it.id} className="goal group">
            <button
              type="button"
              onClick={() => toggle(it.id)}
              className="flex flex-1 items-center gap-[11px] bg-transparent text-left"
            >
              <span
                className="check"
                style={{
                  borderColor: it.done ? "var(--green)" : "var(--line)",
                  background: it.done ? "var(--green-dim)" : "transparent",
                }}
              >
                {it.done && <span className="text-[11px] text-green">✓</span>}
              </span>
              <span
                className="font-[family-name:var(--font-body)] text-[13.5px]"
                style={{
                  color: it.done ? "var(--faint)" : "var(--text)",
                  textDecoration: it.done ? "line-through" : "none",
                }}
              >
                {it.text}
              </span>
            </button>
            <div className="flex items-center opacity-0 transition-opacity group-hover:opacity-100">
              <IconButton label="Edit goal" onClick={() => openEdit(it)}>
                ✎
              </IconButton>
            </div>
          </div>
        ))}
        {items.length === 0 && (
          <div className="py-4 text-center font-[family-name:var(--font-mono)] text-[11px] text-faint">
            No goals for this horizon
          </div>
        )}
        <div className="mt-2">
          <AddButton label={`Add ${tab} goal`} onClick={openNew} />
        </div>
      </div>

      {editing !== null && (
        <Modal title={editing === "new" ? "Add goal" : "Edit goal"} onClose={close}>
          <ModalForm
            onSubmit={save}
            onClose={close}
            onDelete={editing === "new" ? undefined : remove}
            submitLabel={editing === "new" ? "Add" : "Save"}
          >
            <Field label="Goal">
              <TextArea
                autoFocus
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Ship the landing page"
              />
            </Field>
            <Field label="Horizon">
              <SelectInput
                value={horizon}
                onChange={(e) => setHorizon(e.target.value as GoalHorizon)}
              >
                <option value="week">Week</option>
                <option value="month">Month</option>
                <option value="quarter">Quarter</option>
              </SelectInput>
            </Field>
          </ModalForm>
        </Modal>
      )}
    </div>
  );
}
