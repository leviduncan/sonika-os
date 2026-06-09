"use client";

import { useMemo, useState } from "react";
import { Label, Dot } from "./primitives";
import {
  IconButton,
  AddButton,
  Modal,
  ModalForm,
  Field,
  TextInput,
  TextArea,
  SelectInput,
  nextSortOrder,
} from "./editing";
import { createClient } from "@/lib/supabase/client";
import { toast } from "@/components/ui/toast";
import type { Decision, DecisionPriority } from "@/lib/database.types";

// Decisions / IDS queue (PLAN.md §5.7). Reads `decisions` (status='open') live.
// Reorder, Solve, add, and edit are all persisted via the browser client.
export function Decisions({ decisions }: { decisions: Decision[] }) {
  const supabase = useMemo(() => createClient(), []);
  const [list, setList] = useState(decisions);
  const [editing, setEditing] = useState<Decision | "new" | null>(null);
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [priority, setPriority] = useState<DecisionPriority>("watch");

  const move = async (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= list.length) return;

    const prev = list;
    // Swap, then renumber sequentially so sort_order stays 1..n.
    const swapped = [...list];
    [swapped[i], swapped[j]] = [swapped[j], swapped[i]];
    const renumbered = swapped.map((d, idx) => ({ ...d, sort_order: idx + 1 }));
    setList(renumbered);

    // Only positions i and j changed sort_order — persist those two.
    const a = renumbered[i];
    const b = renumbered[j];
    const [ra, rb] = await Promise.all([
      supabase.from("decisions").update({ sort_order: a.sort_order }).eq("id", a.id),
      supabase.from("decisions").update({ sort_order: b.sort_order }).eq("id", b.id),
    ]);
    if (ra.error || rb.error) {
      setList(prev); // revert
      toast("Couldn't reorder decisions", "error");
    }
  };

  const solve = async (id: string) => {
    const prev = list;
    setList((l) => l.filter((d) => d.id !== id));
    const { error } = await supabase.from("decisions").update({ status: "solved" }).eq("id", id);
    if (error) {
      setList(prev); // revert
      toast(`Couldn't mark solved: ${error.message}`, "error");
    }
  };

  const openNew = () => {
    setTitle("");
    setNote("");
    setPriority("watch");
    setEditing("new");
  };
  const openEdit = (d: Decision) => {
    setTitle(d.title);
    setNote(d.note ?? "");
    setPriority(d.priority);
    setEditing(d);
  };
  const close = () => setEditing(null);

  const save = async () => {
    const t = title.trim();
    if (!t) {
      toast("Title is required", "error");
      return;
    }
    const payload = { title: t, note: note.trim() || null, priority };

    if (editing === "new") {
      const prev = list;
      const sort_order = nextSortOrder(list);
      const { data, error } = await supabase
        .from("decisions")
        .insert({ ...payload, sort_order })
        .select()
        .single();
      if (error || !data) {
        toast(`Couldn't add decision: ${error?.message ?? "unknown error"}`, "error");
        return;
      }
      setList([...prev, data]);
      close();
      toast("Decision added", "success");
    } else if (editing) {
      const target = editing;
      const prev = list;
      setList((l) => l.map((d) => (d.id === target.id ? { ...d, ...payload } : d)));
      const { error } = await supabase.from("decisions").update(payload).eq("id", target.id);
      if (error) {
        setList(prev); // revert
        toast(`Couldn't save decision: ${error.message}`, "error");
        return;
      }
      close();
      toast("Decision updated", "success");
    }
  };

  const remove = async () => {
    if (editing === "new" || !editing) return;
    const target = editing;
    const prev = list;
    setList((l) => l.filter((d) => d.id !== target.id));
    close();
    const { error } = await supabase.from("decisions").delete().eq("id", target.id);
    if (error) {
      setList(prev); // revert
      toast(`Couldn't delete decision: ${error.message}`, "error");
    } else {
      toast("Decision removed", "info");
    }
  };

  return (
    <div className="panel span-3" style={{ animationDelay: "280ms", minHeight: 250 }}>
      <div className="flex items-center justify-between">
        <Label accent="var(--red)">Decisions · Identify · Solve</Label>
        <IconButton label="Add decision" onClick={openNew}>
          +
        </IconButton>
      </div>
      <div className="flex flex-col gap-2">
        {list.map((d, i) => (
          <div key={d.id} className="qitem group">
            <div className="mb-1 flex items-center gap-[7px]">
              <Dot status={d.priority} />
              <span className="font-[family-name:var(--font-body)] text-[12.5px] font-medium leading-tight text-text">
                {d.title}
              </span>
              <span className="ml-auto opacity-0 transition-opacity group-hover:opacity-100">
                <IconButton label="Edit decision" onClick={() => openEdit(d)}>
                  ✎
                </IconButton>
              </span>
            </div>
            {d.note && (
              <div className="mb-[7px] ml-3.5 font-[family-name:var(--font-mono)] text-[9.5px] text-faint">
                {d.note}
              </div>
            )}
            <div className="ml-3.5 flex gap-[5px]">
              <button type="button" onClick={() => move(i, -1)} className="arrow">
                ↑
              </button>
              <button type="button" onClick={() => move(i, 1)} className="arrow">
                ↓
              </button>
              <button
                type="button"
                onClick={() => solve(d.id)}
                className="mini ml-auto"
                style={{ color: "var(--green)", borderColor: "rgba(95,212,154,0.3)" }}
              >
                Solved
              </button>
            </div>
          </div>
        ))}
        {list.length === 0 && (
          <div className="py-4 text-center font-[family-name:var(--font-mono)] text-[11px] text-faint">
            All clear ✓
          </div>
        )}
        <AddButton label="Add decision" onClick={openNew} />
      </div>

      {editing !== null && (
        <Modal title={editing === "new" ? "Add decision" : "Edit decision"} onClose={close}>
          <ModalForm
            onSubmit={save}
            onClose={close}
            onDelete={editing === "new" ? undefined : remove}
            submitLabel={editing === "new" ? "Add" : "Save"}
          >
            <Field label="Title">
              <TextInput
                autoFocus
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Pricing: per-seat vs flat?"
              />
            </Field>
            <Field label="Note">
              <TextArea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Optional context…"
              />
            </Field>
            <Field label="Priority">
              <SelectInput
                value={priority}
                onChange={(e) => setPriority(e.target.value as DecisionPriority)}
              >
                <option value="on">On (high)</option>
                <option value="watch">Watch</option>
                <option value="off">Off (low)</option>
              </SelectInput>
            </Field>
          </ModalForm>
        </Modal>
      )}
    </div>
  );
}
