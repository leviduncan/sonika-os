"use client";

import { useMemo, useState } from "react";
import { Label, Bar, Dot, MiniWave, STATUS_COLOR } from "./primitives";
import {
  IconButton,
  Modal,
  ModalForm,
  Field,
  FieldRow,
  TextInput,
  SelectInput,
  nextSortOrder,
} from "./editing";
import { createClient } from "@/lib/supabase/client";
import { toast } from "@/components/ui/toast";
import type { Metric, MetricStatus } from "@/lib/database.types";

// Sparkline shapes lifted from the prototype, keyed by metric. Falls back to a
// gentle rising pattern for any metric without a hand-tuned wave.
const WAVES: Record<string, number[]> = {
  paying_agencies: [20, 30, 25, 40, 35, 55, 45, 60],
  demos_booked: [10, 25, 20, 40, 30, 55, 50, 70],
  trials_live: [15, 20, 18, 30, 28, 35, 30, 42],
  mrr: [5, 8, 6, 12, 10, 18, 15, 22],
  bip_posts: [30, 45, 40, 60, 55, 75, 70, 90],
  qualified_leads: [25, 40, 35, 55, 60, 70, 80, 95],
};
const DEFAULT_WAVE = [20, 30, 28, 45, 40, 60, 55, 75];

function Tile({ m, delay, onEdit }: { m: Metric; delay: number; onEdit: () => void }) {
  const value = Number(m.value);
  const target = Number(m.target);
  const pct = target > 0 ? Math.min(100, Math.round((value / target) * 100)) : 0;
  const sColor = STATUS_COLOR[m.status] ?? "var(--amber)";

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onEdit}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onEdit();
        }
      }}
      title="Edit metric"
      className="tile group cursor-pointer"
      style={{
        animationDelay: `${delay}ms`,
        border: m.hero ? "1px solid rgba(255,176,32,0.3)" : "1px solid var(--line-soft)",
        background: m.hero ? "var(--amber-dim)" : "var(--panel2)",
      }}
    >
      <div className="flex items-start justify-between">
        <span className="max-w-[70%] font-[family-name:var(--font-mono)] text-[9.5px] uppercase leading-tight tracking-[0.08em] text-sub">
          {m.label}
        </span>
        <div className="flex items-center gap-1.5">
          <span className="font-[family-name:var(--font-mono)] text-[11px] text-faint opacity-0 transition-opacity group-hover:opacity-100">
            ✎
          </span>
          <Dot status={m.status} />
        </div>
      </div>
      <div className="mt-2.5 flex items-end justify-between">
        <div className="flex items-baseline gap-1">
          <span
            className="font-[family-name:var(--font-display)] text-[38px] font-extrabold leading-[0.85] tracking-[-0.03em]"
            style={{ color: m.hero ? "var(--amber)" : "var(--text)" }}
          >
            {m.unit}
            {value}
          </span>
          <span className="font-[family-name:var(--font-mono)] text-[12px] text-faint">
            / {m.unit}
            {target}
          </span>
        </div>
        <MiniWave heights={WAVES[m.key] ?? DEFAULT_WAVE} color={sColor} />
      </div>
      <div className="mt-3">
        <Bar pct={pct} color={sColor} />
      </div>
    </div>
  );
}

type Draft = {
  key: string;
  label: string;
  value: string;
  target: string;
  unit: string;
  status: MetricStatus;
  hero: boolean;
};

const slug = (s: string) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

function toDraft(m: Metric): Draft {
  return {
    key: m.key,
    label: m.label,
    value: String(m.value),
    target: String(m.target),
    unit: m.unit,
    status: m.status,
    hero: m.hero,
  };
}

const EMPTY_DRAFT: Draft = {
  key: "",
  label: "",
  value: "0",
  target: "0",
  unit: "",
  status: "watch",
  hero: false,
};

export function Scoreboard({ metrics }: { metrics: Metric[] }) {
  const supabase = useMemo(() => createClient(), []);
  const [list, setList] = useState<Metric[]>(metrics);
  // null = closed; "new" = adding; Metric = editing that row.
  const [editing, setEditing] = useState<Metric | "new" | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);

  const openNew = () => {
    setDraft(EMPTY_DRAFT);
    setEditing("new");
  };
  const openEdit = (m: Metric) => {
    setDraft(toDraft(m));
    setEditing(m);
  };
  const close = () => setEditing(null);

  const save = async () => {
    const key = (draft.key.trim() || slug(draft.label)).trim();
    if (!key || !draft.label.trim()) {
      toast("Label and key are required", "error");
      return;
    }
    const payload = {
      key,
      label: draft.label.trim(),
      value: Number(draft.value) || 0,
      target: Number(draft.target) || 0,
      unit: draft.unit.trim(),
      status: draft.status,
      hero: draft.hero,
    };

    if (editing === "new") {
      const prev = list;
      const sort_order = nextSortOrder(list);
      const { data, error } = await supabase
        .from("metrics")
        .insert({ ...payload, sort_order })
        .select()
        .single();
      if (error || !data) {
        toast(`Couldn't add metric: ${error?.message ?? "unknown error"}`, "error");
        return;
      }
      setList([...prev, data]);
      close();
      toast("Metric added", "success");
    } else if (editing) {
      const target = editing;
      const prev = list;
      setList((l) => l.map((m) => (m.id === target.id ? { ...m, ...payload } : m)));
      const { error } = await supabase.from("metrics").update(payload).eq("id", target.id);
      if (error) {
        setList(prev); // revert
        toast(`Couldn't save metric: ${error.message}`, "error");
        return;
      }
      close();
      toast("Metric updated", "success");
    }
  };

  const remove = async () => {
    if (editing === "new" || !editing) return;
    const target = editing;
    const prev = list;
    setList((l) => l.filter((m) => m.id !== target.id));
    close();
    const { error } = await supabase.from("metrics").delete().eq("id", target.id);
    if (error) {
      setList(prev); // revert
      toast(`Couldn't delete metric: ${error.message}`, "error");
    } else {
      toast("Metric removed", "info");
    }
  };

  return (
    <div className="panel span-8" style={{ animationDelay: "120ms" }}>
      <div className="flex items-center justify-between">
        <Label>Scoreboard · Leading Indicators</Label>
        <IconButton label="Add metric" onClick={openNew}>
          +
        </IconButton>
      </div>
      <div className="tilegrid">
        {list.map((m, i) => (
          <Tile key={m.id} m={m} delay={160 + i * 40} onEdit={() => openEdit(m)} />
        ))}
        {list.length === 0 && (
          <div className="col-span-full py-6 text-center font-[family-name:var(--font-mono)] text-[11px] text-faint">
            No metrics yet — add your first leading indicator
          </div>
        )}
      </div>

      {editing !== null && (
        <Modal title={editing === "new" ? "Add metric" : "Edit metric"} onClose={close}>
          <ModalForm
            onSubmit={save}
            onClose={close}
            onDelete={editing === "new" ? undefined : remove}
            submitLabel={editing === "new" ? "Add" : "Save"}
          >
            <Field label="Label">
              <TextInput
                autoFocus
                value={draft.label}
                onChange={(e) => setDraft((d) => ({ ...d, label: e.target.value }))}
                placeholder="Paying Agencies"
              />
            </Field>
            <FieldRow>
              <Field label="Value">
                <TextInput
                  type="number"
                  value={draft.value}
                  onChange={(e) => setDraft((d) => ({ ...d, value: e.target.value }))}
                />
              </Field>
              <Field label="Target">
                <TextInput
                  type="number"
                  value={draft.target}
                  onChange={(e) => setDraft((d) => ({ ...d, target: e.target.value }))}
                />
              </Field>
              <Field label="Unit">
                <TextInput
                  value={draft.unit}
                  onChange={(e) => setDraft((d) => ({ ...d, unit: e.target.value }))}
                  placeholder="$"
                />
              </Field>
            </FieldRow>
            <FieldRow>
              <Field label="Status">
                <SelectInput
                  value={draft.status}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, status: e.target.value as MetricStatus }))
                  }
                >
                  <option value="on">On track</option>
                  <option value="watch">Watch</option>
                  <option value="off">Off track</option>
                </SelectInput>
              </Field>
              <Field label="Key (id)">
                <TextInput
                  value={draft.key}
                  onChange={(e) => setDraft((d) => ({ ...d, key: e.target.value }))}
                  placeholder={slug(draft.label) || "auto"}
                  disabled={editing !== "new"}
                />
              </Field>
            </FieldRow>
            <label
              style={{
                display: "flex",
                cursor: "pointer",
                alignItems: "center",
                gap: 8,
                marginTop: 4,
              }}
            >
              <input
                type="checkbox"
                checked={draft.hero}
                onChange={(e) => setDraft((d) => ({ ...d, hero: e.target.checked }))}
                style={{ accentColor: "var(--amber)", width: 15, height: 15 }}
              />
              <span className="font-[family-name:var(--font-body)] text-[13px] text-sub">
                Highlight as hero tile
              </span>
            </label>
          </ModalForm>
        </Modal>
      )}
    </div>
  );
}
