"use client";

// components/admin/ui.tsx
// Small building blocks shared by every admin page.

import { useEffect, useRef } from "react";

// eslint-disable-next-line @next/next/no-img-element
const Img = (props: React.ImgHTMLAttributes<HTMLImageElement>) => <img loading="lazy" alt="" {...props} />;

export function fmtDate(iso?: string | null) {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" });
}

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1">
        <h1 className="heading-1">{title}</h1>
        {description && <p className="text-body max-w-2xl">{description}</p>}
      </div>
      {action}
    </header>
  );
}

export interface TabDef {
  id: string;
  label: string;
  count?: number;
}

export function Tabs({
  tabs,
  active,
  onChange,
}: {
  tabs: TabDef[];
  active: string;
  onChange: (id: string) => void;
}) {
  return (
    <div role="tablist" className="-mx-4 mb-6 flex gap-1 overflow-x-auto border-b border-line px-4 sm:mx-0 sm:px-0">
      {tabs.map((t) => {
        const on = t.id === active;
        return (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={on}
            onClick={() => onChange(t.id)}
            className={`shrink-0 border-b-2 px-4 py-2.5 text-xs font-medium transition-colors ${
              on ? "border-tertiary text-secondary" : "border-transparent text-muted hover:text-secondary"
            }`}
          >
            {t.label}
            {t.count !== undefined && <span className="text-small ml-2">{t.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function Notice({
  tone = "error",
  children,
}: {
  tone?: "error" | "success" | "info";
  children: React.ReactNode;
}) {
  const style =
    tone === "error"
      ? "border-red-200 bg-red-50 text-red-800"
      : tone === "success"
        ? "border-green-200 bg-green-50 text-green-800"
        : "border-line bg-primary-muted text-secondary";
  return (
    <p role={tone === "error" ? "alert" : "status"} className={`rounded-lg border px-4 py-3 text-[13px] ${style}`}>
      {children}
    </p>
  );
}

export function Badge({
  tone = "muted",
  children,
}: {
  tone?: "success" | "muted" | "warning" | "danger";
  children: React.ReactNode;
}) {
  const style = {
    success: "bg-green-100 text-green-800",
    muted: "bg-secondary-soft text-muted",
    warning: "bg-tertiary-soft text-secondary",
    danger: "bg-red-100 text-red-800",
  }[tone];
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-medium ${style}`}>
      {children}
    </span>
  );
}

/** Square thumbnail with a first-letter fallback. */
export function Thumb({ src, name }: { src: string | null; name: string }) {
  return (
    <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line bg-secondary-soft font-heading text-sm font-bold text-secondary/40">
      {src ? <Img src={src} alt={name} className="size-full object-cover" /> : name.charAt(0).toUpperCase()}
    </div>
  );
}

/** Native <dialog>: focus trap, Esc to close and backdrop come from the browser. */
export function Modal({
  open,
  title,
  onClose,
  wide,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  wide?: boolean;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose(); // click on the backdrop
      }}
      className={`m-auto w-[calc(100%-2rem)] ${
        wide ? "max-w-2xl" : "max-w-md"
      } rounded-2xl border border-line bg-primary p-0 text-secondary shadow-(--shadow-card) backdrop:bg-secondary/50`}
    >
      {open && (
        <div className="max-h-[85vh] overflow-y-auto p-5 sm:p-6">
          <div className="mb-5 flex items-start justify-between gap-4">
            <h2 className="heading-2">{title}</h2>
            <button
              type="button"
              aria-label="Close"
              onClick={onClose}
              className="-m-1 size-8 rounded-full text-lg leading-none text-muted hover:bg-secondary-soft"
            >
              ×
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Delete",
  busy,
  error,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  busy?: boolean;
  error?: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal open={open} title={title} onClose={onCancel}>
      <div className="space-y-4">
        <p className="text-body">{message}</p>
        {error && <Notice>{error}</Notice>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="btn-outline btn-sm">
            Cancel
          </button>
          <button type="button" onClick={onConfirm} disabled={busy} className="btn-danger btn-sm">
            {busy ? "Working…" : confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}