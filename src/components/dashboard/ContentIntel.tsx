"use client";

import { useMemo, useState } from "react";
import { Label } from "./primitives";
import {
  IconButton,
  AddButton,
  Modal,
  ModalForm,
  Field,
  FieldRow,
  TextInput,
  TextArea,
  SelectInput,
} from "./editing";
import { createClient } from "@/lib/supabase/client";
import { toast } from "@/components/ui/toast";
import type { Intel, IntelCategory } from "@/lib/database.types";

const TABS: { key: IntelCategory; label: string }[] = [
  { key: "competitors", label: "Competitors" },
  { key: "x_signals", label: "X Signals" },
  { key: "top_comments", label: "Top Comments" },
  { key: "trends", label: "Trends" },
];

// Content Intelligence (PLAN.md §5.8). Reads `intel` live, tabbed by category.
// Auto-filled by the n8n ingest cron; also editable by hand here.
export function ContentIntel({
  intelByCategory,
}: {
  intelByCategory: Record<IntelCategory, Intel[]>;
}) {
  const supabase = useMemo(() => createClient(), []);
  const [tab, setTab] = useState<IntelCategory>("competitors");
  const [list, setList] = useState<Intel[]>(() =>
    TABS.flatMap((t) => intelByCategory[t.key] ?? []),
  );
  const [editing, setEditing] = useState<Intel | "new" | null>(null);
  const [category, setCategory] = useState<IntelCategory>("competitors");
  const [source, setSource] = useState("");
  const [body, setBody] = useState("");
  const [tag, setTag] = useState("");

  const items = list.filter((it) => it.category === tab);

  const openNew = () => {
    setCategory(tab);
    setSource("");
    setBody("");
    setTag("");
    setEditing("new");
  };
  const openEdit = (it: Intel) => {
    setCategory(it.category);
    setSource(it.source ?? "");
    setBody(it.body);
    setTag(it.tag ?? "");
    setEditing(it);
  };
  const close = () => setEditing(null);

  const save = async () => {
    const text = body.trim();
    if (!text) {
      toast("Body is required", "error");
      return;
    }
    const payload = {
      category,
      source: source.trim() || null,
      body: text,
      tag: tag.trim() || null,
    };

    if (editing === "new") {
      const prev = list;
      const { data, error } = await supabase.from("intel").insert(payload).select().single();
      if (error || !data) {
        toast(`Couldn't add item: ${error?.message ?? "unknown error"}`, "error");
        return;
      }
      setList([...prev, data]);
      setTab(category);
      close();
      toast("Intel added", "success");
    } else if (editing) {
      const target = editing;
      const prev = list;
      setList((l) => l.map((it) => (it.id === target.id ? { ...it, ...payload } : it)));
      const { error } = await supabase.from("intel").update(payload).eq("id", target.id);
      if (error) {
        setList(prev); // revert
        toast(`Couldn't save item: ${error.message}`, "error");
        return;
      }
      close();
      toast("Intel updated", "success");
    }
  };

  const remove = async () => {
    if (editing === "new" || !editing) return;
    const target = editing;
    const prev = list;
    setList((l) => l.filter((it) => it.id !== target.id));
    close();
    const { error } = await supabase.from("intel").delete().eq("id", target.id);
    if (error) {
      setList(prev); // revert
      toast(`Couldn't delete item: ${error.message}`, "error");
    } else {
      toast("Intel removed", "info");
    }
  };

  return (
    <div className="panel span-8" style={{ animationDelay: "320ms" }}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label accent="var(--cyan)">Content Intelligence · Fuel</Label>
        <div className="flex items-center gap-1">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className="tab"
              style={{
                color: tab === t.key ? "var(--bg)" : "var(--sub)",
                background: tab === t.key ? "var(--cyan)" : "transparent",
                borderColor: tab === t.key ? "var(--cyan)" : "var(--line)",
              }}
            >
              {t.label}
            </button>
          ))}
          <IconButton label="Add intel item" onClick={openNew}>
            +
          </IconButton>
        </div>
      </div>

      <div className="mt-1 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((it, i) => (
          <div key={it.id} className="intel-card group" style={{ animationDelay: `${i * 60}ms` }}>
            <div className="flex items-start justify-between gap-2">
              {it.tag ? (
                <span
                  className="self-start rounded-full px-[7px] py-0.5 font-[family-name:var(--font-mono)] text-[8.5px] uppercase tracking-[0.1em] text-cyan"
                  style={{ background: "rgba(99,184,203,0.12)" }}
                >
                  {it.tag}
                </span>
              ) : (
                <span />
              )}
              <span className="opacity-0 transition-opacity group-hover:opacity-100">
                <IconButton label="Edit intel item" onClick={() => openEdit(it)}>
                  ✎
                </IconButton>
              </span>
            </div>
            {it.source && (
              <div className="mt-2.5 font-[family-name:var(--font-body)] text-[12.5px] font-semibold text-text">
                {it.source}
              </div>
            )}
            <div className="mt-[3px] font-[family-name:var(--font-body)] text-[12px] leading-snug text-sub">
              {it.body}
            </div>
          </div>
        ))}
        {items.length === 0 && (
          <div className="col-span-full py-6 text-center font-[family-name:var(--font-mono)] text-[11px] text-faint">
            No items yet · auto-pulled via n8n, or add one
          </div>
        )}
      </div>

      <div className="mt-3 flex items-center justify-between">
        <span className="font-[family-name:var(--font-mono)] text-[9px] tracking-[0.06em] text-faint">
          ↻ AUTO-PULLED VIA n8n · OR ADD BY HAND
        </span>
        <AddButton label={`Add ${TABS.find((t) => t.key === tab)?.label.toLowerCase()} item`} onClick={openNew} />
      </div>

      {editing !== null && (
        <Modal title={editing === "new" ? "Add intel" : "Edit intel"} onClose={close}>
          <ModalForm
            onSubmit={save}
            onClose={close}
            onDelete={editing === "new" ? undefined : remove}
            submitLabel={editing === "new" ? "Add" : "Save"}
          >
            <Field label="Category">
              <SelectInput
                value={category}
                onChange={(e) => setCategory(e.target.value as IntelCategory)}
              >
                {TABS.map((t) => (
                  <option key={t.key} value={t.key}>
                    {t.label}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <FieldRow>
              <Field label="Source">
                <TextInput
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  placeholder="Competitor X"
                />
              </Field>
              <Field label="Tag">
                <TextInput
                  value={tag}
                  onChange={(e) => setTag(e.target.value)}
                  placeholder="pricing"
                />
              </Field>
            </FieldRow>
            <Field label="Body">
              <TextArea
                autoFocus
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="What's the signal?"
              />
            </Field>
          </ModalForm>
        </Modal>
      )}
    </div>
  );
}
