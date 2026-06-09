"use client";

import {
  useEffect,
  useState,
  type CSSProperties,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { createPortal } from "react-dom";

/* Shared in-app editing primitives (add / edit / delete across panels).

   Styled with inline styles on purpose: the rest of this dashboard styles
   itself the same way (primitives.tsx, CompanyBrain…), and inline styles are
   immune to CSS-bundler/HMR caching — the edit UI always renders correctly.
   All writes go straight to Supabase via the browser client; RLS grants the
   single authenticated user full CRUD (supabase/migrations). */

/* ---------- icon + add buttons ---------- */

export function IconButton({
  label,
  onClick,
  children,
  danger = false,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
  danger?: boolean;
}) {
  const [hover, setHover] = useState(false);
  const accent = danger ? "var(--red)" : "var(--amber)";
  const accentDim = danger ? "var(--red-dim)" : "var(--amber-dim)";
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        width: 24,
        height: 24,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
        fontFamily: "var(--font-mono)",
        fontSize: 12,
        lineHeight: 1,
        borderRadius: 7,
        cursor: "pointer",
        color: hover ? accent : "var(--faint)",
        background: hover ? accentDim : "transparent",
        border: `1px solid ${hover ? accent : "var(--line)"}`,
        transition: "color .15s, background .15s, border-color .15s",
      }}
    >
      {children}
    </button>
  );
}

export function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  const [hover, setHover] = useState(false);
  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        width: "100%",
        fontFamily: "var(--font-mono)",
        fontSize: 10,
        letterSpacing: "0.06em",
        textTransform: "uppercase",
        padding: "8px 10px",
        borderRadius: 8,
        cursor: "pointer",
        color: hover ? "var(--amber)" : "var(--sub)",
        background: "transparent",
        border: `1px dashed ${hover ? "var(--amber)" : "var(--line)"}`,
        transition: "color .15s, border-color .15s",
      }}
    >
      + {label}
    </button>
  );
}

/* ---------- modal shell ---------- */

export function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  // Portal to <body>: the panels animate with a CSS transform, which makes any
  // transformed panel the containing block for `position: fixed` — trapping the
  // modal inside that panel. Rendering into <body> escapes every such ancestor
  // so the overlay truly covers the viewport and sits above all panels.
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    // Defer the flip out of the effect body (react-hooks/set-state-in-effect),
    // matching the pattern used in TopBar.
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    // lock background scroll while the dialog is open
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  if (!mounted) return null;

  return createPortal(
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1000,
        background: "rgba(0,0,0,0.65)",
        backdropFilter: "blur(3px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 440,
          maxHeight: "90vh",
          overflowY: "auto",
          background: "var(--panel)",
          border: "1px solid var(--line)",
          borderRadius: 16,
          padding: 22,
          boxShadow: "0 24px 70px rgba(0,0,0,0.55)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            paddingBottom: 14,
            marginBottom: 16,
            borderBottom: "1px solid var(--line-soft)",
          }}
        >
          <span
            style={{
              width: 6,
              height: 6,
              borderRadius: 2,
              background: "var(--amber)",
              boxShadow: "0 0 8px var(--amber)",
            }}
          />
          <span
            style={{
              fontFamily: "var(--font-display)",
              fontSize: 17,
              fontWeight: 700,
              color: "var(--text)",
            }}
          >
            {title}
          </span>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}

/* ---------- form fields ---------- */

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 14 }}>
      <span
        style={{
          fontFamily: "var(--font-mono)",
          fontSize: 10,
          textTransform: "uppercase",
          letterSpacing: "0.12em",
          color: "var(--faint)",
        }}
      >
        {label}
      </span>
      {children}
    </label>
  );
}

export function FieldRow({ children }: { children: ReactNode }) {
  return <div style={{ display: "flex", gap: 10 }}>{children}</div>;
}

const INPUT_BASE: CSSProperties = {
  width: "100%",
  boxSizing: "border-box",
  background: "var(--panel2)",
  border: "1px solid var(--line)",
  borderRadius: 9,
  padding: "9px 11px",
  color: "var(--text)",
  fontFamily: "var(--font-body)",
  fontSize: 13.5,
  outline: "none",
  transition: "border-color .15s, box-shadow .15s",
};

function focusRing(focused: boolean): CSSProperties {
  return focused
    ? { borderColor: "var(--amber)", boxShadow: "0 0 0 3px var(--amber-dim)" }
    : {};
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  const [f, setF] = useState(false);
  const { style, onFocus, onBlur, ...rest } = props;
  return (
    <input
      {...rest}
      style={{ ...INPUT_BASE, ...focusRing(f), ...style }}
      onFocus={(e) => {
        setF(true);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        setF(false);
        onBlur?.(e);
      }}
    />
  );
}

export function TextArea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const [f, setF] = useState(false);
  const { style, onFocus, onBlur, ...rest } = props;
  return (
    <textarea
      {...rest}
      style={{
        ...INPUT_BASE,
        minHeight: 72,
        lineHeight: 1.45,
        resize: "vertical",
        ...focusRing(f),
        ...style,
      }}
      onFocus={(e) => {
        setF(true);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        setF(false);
        onBlur?.(e);
      }}
    />
  );
}

// down-chevron so the dark select still reads as a dropdown
const CHEVRON =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2367666f' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'><polyline points='6 9 12 15 18 9'/></svg>";

export function SelectInput(props: SelectHTMLAttributes<HTMLSelectElement>) {
  const [f, setF] = useState(false);
  const { style, onFocus, onBlur, children, ...rest } = props;
  return (
    <select
      {...rest}
      style={{
        ...INPUT_BASE,
        appearance: "none",
        WebkitAppearance: "none",
        cursor: "pointer",
        paddingRight: 30,
        backgroundImage: `url("${CHEVRON}")`,
        backgroundRepeat: "no-repeat",
        backgroundPosition: "right 11px center",
        ...focusRing(f),
        ...style,
      }}
      onFocus={(e) => {
        setF(true);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        setF(false);
        onBlur?.(e);
      }}
    >
      {children}
    </select>
  );
}

/* ---------- action buttons ---------- */

type BtnVariant = "primary" | "ghost" | "danger";

function ActionButton({
  variant,
  children,
  disabled,
  onClick,
  type = "button",
  style,
}: {
  variant: BtnVariant;
  children: ReactNode;
  disabled?: boolean;
  onClick?: () => void;
  type?: "button" | "submit";
  style?: CSSProperties;
}) {
  const [hover, setHover] = useState(false);

  const base: CSSProperties = {
    fontFamily: "var(--font-body)",
    fontSize: 12.5,
    fontWeight: variant === "primary" ? 600 : 500,
    padding: "9px 18px",
    borderRadius: 9,
    cursor: disabled ? "default" : "pointer",
    opacity: disabled ? 0.55 : 1,
    transition: "filter .15s, color .15s, border-color .15s, background .15s",
  };

  const variants: Record<BtnVariant, CSSProperties> = {
    primary: {
      color: "var(--bg)",
      background: "var(--amber)",
      border: "1px solid var(--amber)",
      filter: hover && !disabled ? "brightness(1.08)" : "none",
    },
    ghost: {
      color: hover ? "var(--text)" : "var(--sub)",
      background: "transparent",
      border: `1px solid ${hover ? "var(--faint)" : "var(--line)"}`,
    },
    danger: {
      color: "var(--red)",
      background: hover ? "var(--red-dim)" : "transparent",
      border: `1px solid ${hover ? "var(--red)" : "rgba(255,111,82,0.3)"}`,
    },
  };

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{ ...base, ...variants[variant], ...style }}
    >
      {children}
    </button>
  );
}

/* Wraps a form with Save / Cancel (and optional Delete), managing busy state.
   `onSubmit` performs the write and closes the modal on success; if it throws,
   the modal stays open so the user can retry. */
export function ModalForm({
  onSubmit,
  onClose,
  onDelete,
  submitLabel = "Save",
  children,
}: {
  onSubmit: () => Promise<void>;
  onClose: () => void;
  onDelete?: () => Promise<void>;
  submitLabel?: string;
  children: ReactNode;
}) {
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void run(onSubmit);
      }}
    >
      {children}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          marginTop: 20,
          paddingTop: 16,
          borderTop: "1px solid var(--line-soft)",
        }}
      >
        {onDelete && (
          <ActionButton variant="danger" disabled={busy} onClick={() => void run(onDelete)}>
            Delete
          </ActionButton>
        )}
        <ActionButton variant="ghost" disabled={busy} onClick={onClose} style={{ marginLeft: "auto" }}>
          Cancel
        </ActionButton>
        <ActionButton variant="primary" type="submit" disabled={busy}>
          {busy ? "Saving…" : submitLabel}
        </ActionButton>
      </div>
    </form>
  );
}

/* Next sort_order for an append (max + 1, or 1 for an empty list). */
export function nextSortOrder(items: { sort_order: number }[]): number {
  return items.reduce((max, it) => Math.max(max, it.sort_order), 0) + 1;
}
