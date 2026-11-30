"use client";

// components/admin/CrudPanel.tsx
// One reusable "table + add/edit modal + delete confirm" for any admin resource.
// You describe the columns and the form fields; it does the rest.
//
// Works with useAdminCrud (hooks/useAdmin.ts): create / update / remove THROW an ApiError,
// so this component owns the error display: per-field messages under inputs, anything else
// in a notice at the bottom of the form or dialog.

import { useEffect, useMemo, useState } from "react";
import type { AdminCrud } from "@/hooks/useAdmin";
import { toApiError } from "@/hooks/useApi";
import { ConfirmDialog, Modal, Notice } from "@/components/admin/ui";
import { mediaUrl } from "@/lib/site";

// eslint-disable-next-line @next/next/no-img-element
const Img = (props: React.ImgHTMLAttributes<HTMLImageElement>) => <img loading="lazy" alt="" {...props} />;

/* ------------------------------ Types ------------------------------ */

export interface SelectOption {
  value: string;
  label: string;
}

export interface FieldDef {
  name: string; // key in the API payload
  label: string;
  type: "text" | "number" | "textarea" | "checkbox" | "select" | "image" | "specs";
  required?: boolean; // for "image": required when creating only
  options?: SelectOption[]; // select
  placeholder?: string;
  help?: string;
  maxLength?: number;
  step?: string;
  min?: number;
  half?: boolean; // half width from the sm breakpoint
  preview?: (value: string) => string | null; // select: show an image for the chosen option
}

export interface ColumnDef<T> {
  header: string;
  cell: (row: T) => React.ReactNode;
  className?: string;
}

type Values = Record<string, unknown>;
type Pair = { k: string; v: string };
type FieldErrors = Record<string, string>;

/* ----------------------------- Helpers ----------------------------- */

/** A relation can arrive as a UUID or as a nested object. */
export function refId(x: unknown): string {
  if (!x) return "";
  if (typeof x === "string") return x;
  if (typeof x === "object" && "id" in x) return String((x as { id: unknown }).id);
  return "";
}

export function refName(x: unknown, list: { id: string; name: string }[]): string {
  if (x && typeof x === "object" && "name" in x) return String((x as { name: unknown }).name);
  const id = refId(x);
  return list.find((i) => i.id === id)?.name ?? "—";
}

function initialValues(fields: FieldDef[], row: Values | null, defaults: Values): Values {
  const out: Values = {};
  for (const f of fields) {
    const raw = row ? row[f.name] : defaults[f.name];
    switch (f.type) {
      case "checkbox":
        out[f.name] = raw === undefined ? false : Boolean(raw);
        break;
      case "select":
        out[f.name] = refId(raw);
        break;
      case "image":
        out[f.name] = null;
        break;
      case "specs": {
        const pairs: Pair[] =
          raw && typeof raw === "object" && !Array.isArray(raw)
            ? Object.entries(raw as Record<string, unknown>).map(([k, v]) => ({ k, v: String(v) }))
            : [];
        out[f.name] = pairs.length ? pairs : [{ k: "", v: "" }];
        break;
      }
      default:
        out[f.name] = raw === undefined || raw === null ? "" : String(raw);
    }
  }
  return out;
}

function buildPayload(fields: FieldDef[], values: Values): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const f of fields) {
    const v = values[f.name];
    switch (f.type) {
      case "checkbox":
        out[f.name] = Boolean(v);
        break;
      case "select":
        out[f.name] = v === "" ? null : v;
        break;
      case "image":
        if (v instanceof File) out[f.name] = v; // unchanged image: don't send the field
        break;
      case "specs":
        out[f.name] = Object.fromEntries(
          (v as Pair[]).filter((p) => p.k.trim() !== "").map((p) => [p.k.trim(), p.v.trim()])
        );
        break;
      case "number": {
        // Sent as a string so decimals stay exact. Empty -> null, so an optional number
        // (e.g. minimum order quantity) can be cleared while editing.
        const s = String(v ?? "").trim();
        out[f.name] = s === "" ? null : s;
        break;
      }
      default:
        out[f.name] = String(v ?? "").trim();
    }
  }
  return out;
}

/* ---------------------------- Field inputs -------------------------- */

function ImageField({
  id,
  existingUrl,
  onChange,
}: {
  id: string;
  existingUrl: string | null;
  onChange: (file: File | null) => void;
}) {
  const [preview, setPreview] = useState<string | null>(null);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  const shown = preview ?? existingUrl;

  return (
    <div className="flex flex-wrap items-center gap-3 sm:flex-nowrap sm:gap-4">
      <div className="size-16 shrink-0 overflow-hidden rounded-lg border border-line bg-secondary-soft">
        {shown && <Img src={shown} alt="" className="size-full object-cover" />}
      </div>
      <input
        id={id}
        type="file"
        accept="image/*"
        onChange={(e) => {
          const file = e.target.files?.[0] ?? null;
          setPreview(file ? URL.createObjectURL(file) : null);
          onChange(file);
        }}
        className="w-full min-w-0 flex-1 text-[12px] file:mr-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-secondary-soft file:px-4 file:py-2 file:text-[11px] file:font-medium file:text-secondary"
      />
    </div>
  );
}

function SpecsEditor({ value, onChange }: { value: Pair[]; onChange: (v: Pair[]) => void }) {
  const patch = (i: number, part: Partial<Pair>) => onChange(value.map((p, idx) => (idx === i ? { ...p, ...part } : p)));
  return (
    <div className="space-y-3 sm:space-y-2">
      {value.map((p, i) => (
        <div
          key={i}
          className="flex flex-col gap-2 rounded-lg border border-line p-2.5 sm:flex-row sm:items-center sm:border-0 sm:p-0"
        >
          <input
            aria-label="Specification name"
            className="input min-w-0 sm:flex-1"
            placeholder="e.g. Power"
            value={p.k}
            onChange={(e) => patch(i, { k: e.target.value })}
          />
          <input
            aria-label="Specification value"
            className="input min-w-0 sm:flex-1"
            placeholder="e.g. 5 kW"
            value={p.v}
            onChange={(e) => patch(i, { v: e.target.value })}
          />
          <button
            type="button"
            aria-label="Remove specification"
            onClick={() => onChange(value.filter((_, idx) => idx !== i))}
            className="h-9 shrink-0 self-end rounded-lg px-3 text-[12px] text-muted hover:bg-secondary-soft sm:size-10 sm:self-auto sm:p-0 sm:text-lg"
          >
            <span className="sm:hidden">Remove</span>
            <span aria-hidden className="hidden sm:inline">×</span>
          </button>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...value, { k: "", v: "" }])} className="btn-outline btn-sm">
        Add specification
      </button>
    </div>
  );
}

const FieldError = ({ message }: { message?: string }) =>
  message ? (
    <p className="mt-1.5 text-[12px] text-red-700" role="alert">
      {message}
    </p>
  ) : null;

/* ------------------------------ Form ------------------------------- */

function RecordForm({
  fields,
  row,
  defaults,
  submitLabel,
  busy,
  apiError,
  fieldErrors,
  onSubmit,
  onCancel,
}: {
  fields: FieldDef[];
  row: Values | null;
  defaults: Values;
  submitLabel: string;
  busy: boolean;
  apiError: string | null;
  fieldErrors: FieldErrors;
  onSubmit: (payload: Record<string, unknown>) => void;
  onCancel: () => void;
}) {
  const [values, setValues] = useState<Values>(() => initialValues(fields, row, defaults));
  const [problem, setProblem] = useState<string | null>(null);
  const set = (name: string, v: unknown) => setValues((s) => ({ ...s, [name]: v }));

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    for (const f of fields) {
      if (!f.required) continue;
      const v = values[f.name];
      let empty = false;
      if (f.type === "image") empty = !(v instanceof File) && !(row && row[f.name]);
      else if (typeof v === "string") empty = v.trim() === "";
      if (empty) return setProblem(`${f.label} is required.`);
    }
    setProblem(null);
    onSubmit(buildPayload(fields, values));
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="w-full min-w-0 space-y-5">
      {/* grid-cols-1 is essential: without it the mobile column is auto-sized and wide
          children (selects, file inputs, spec rows) push the form past the screen. */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {fields.map((f) => {
          const id = `field-${f.name}`;
          const v = values[f.name];
          const wrap = `min-w-0 ${f.half ? "" : "sm:col-span-2"}`;
          const error = fieldErrors[f.name];

          if (f.type === "checkbox") {
            return (
              <div key={f.name} className={wrap}>
                <label className="flex items-center gap-2.5 text-[13px]">
                  <input
                    type="checkbox"
                    checked={Boolean(v)}
                    onChange={(e) => set(f.name, e.target.checked)}
                    className="size-4 shrink-0 accent-secondary"
                  />
                  <span className="min-w-0">{f.label}</span>
                </label>
                <FieldError message={error} />
              </div>
            );
          }

          return (
            <div key={f.name} className={wrap}>
              <label htmlFor={id} className="label">
                {f.label}
                {f.required && <span className="text-red-700"> *</span>}
              </label>

              {f.type === "textarea" ? (
                <textarea
                  id={id}
                  rows={3}
                  className="input min-w-0"
                  maxLength={f.maxLength}
                  placeholder={f.placeholder}
                  value={String(v ?? "")}
                  onChange={(e) => set(f.name, e.target.value)}
                />
              ) : f.type === "select" ? (
                <>
                  <select
                    id={id}
                    className="input min-w-0 max-w-full truncate"
                    value={String(v ?? "")}
                    onChange={(e) => set(f.name, e.target.value)}
                  >
                    <option value="">{f.required ? "Select…" : "None"}</option>
                    {(f.options ?? []).map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                  {f.preview && v ? (
                    <div className="mt-2 size-16 overflow-hidden rounded-lg border border-line bg-secondary-soft">
                      {f.preview(String(v)) && <Img src={f.preview(String(v))!} alt="" className="size-full object-cover" />}
                    </div>
                  ) : null}
                </>
              ) : f.type === "image" ? (
                <ImageField
                  id={id}
                  existingUrl={row ? mediaUrl((row[f.name] as string | null) ?? null) : null}
                  onChange={(file) => set(f.name, file)}
                />
              ) : f.type === "specs" ? (
                <SpecsEditor value={v as Pair[]} onChange={(next) => set(f.name, next)} />
              ) : (
                <input
                  id={id}
                  className="input min-w-0"
                  type={f.type === "number" ? "number" : "text"}
                  inputMode={f.type === "number" ? "decimal" : undefined}
                  step={f.step}
                  min={f.min}
                  maxLength={f.maxLength}
                  placeholder={f.placeholder}
                  value={String(v ?? "")}
                  onChange={(e) => set(f.name, e.target.value)}
                />
              )}

              <FieldError message={error} />
              {f.help && <p className="text-small mt-1.5">{f.help}</p>}
            </div>
          );
        })}
      </div>

      {(problem || apiError) && <Notice>{problem ?? apiError}</Notice>}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button type="button" onClick={onCancel} className="btn-outline btn-sm w-full sm:w-auto">
          Cancel
        </button>
        <button type="submit" disabled={busy} className="btn-secondary btn-sm w-full sm:w-auto">
          {busy ? "Saving…" : submitLabel}
        </button>
      </div>
    </form>
  );
}

/* ------------------------------ Panel ------------------------------ */

export default function CrudPanel<T extends { id: string }, C extends object, U extends object>({
  noun,
  crud,
  fields,
  columns,
  defaults = { is_active: true },
  searchText,
  wide,
}: {
  noun: string; // "brand", "product" ... used in button + dialog text
  crud: AdminCrud<T, C, U>;
  fields: FieldDef[];
  columns: ColumnDef<T>[];
  defaults?: Values;
  searchText?: (row: T) => string;
  wide?: boolean;
}) {
  const [editing, setEditing] = useState<{ row: T | null } | null>(null);
  const [deleting, setDeleting] = useState<T | null>(null);
  const [query, setQuery] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q && searchText ? crud.items.filter((r) => searchText(r).toLowerCase().includes(q)) : crud.items;
  }, [crud.items, query, searchText]);

  function clearErrors() {
    setActionError(null);
    setFieldErrors({});
  }

  function openForm(row: T | null) {
    clearErrors();
    setEditing({ row });
  }

  async function handleSubmit(payload: Record<string, unknown>) {
    clearErrors();
    try {
      if (editing?.row) await crud.update(editing.row.id, payload as unknown as U);
      else await crud.create(payload as unknown as C);
      setEditing(null);
    } catch (e) {
      const err = toApiError(e);
      // Messages for fields in this form go under their inputs; the rest (e.g. "A variant with
      // this product, color and size already exists.") goes in the notice.
      const known = new Set(fields.map((f) => f.name));
      const mine: FieldErrors = {};
      const other: string[] = [];
      for (const [key, msg] of Object.entries(err.fieldErrors)) {
        if (known.has(key)) mine[key] = msg;
        else other.push(msg);
      }
      setFieldErrors(mine);
      setActionError(
        other.length ? other.join(" ") : Object.keys(mine).length ? "Please fix the highlighted fields." : err.message
      );
    }
  }

  async function handleDelete() {
    if (!deleting) return;
    setActionError(null);
    try {
      await crud.remove(deleting.id);
      setDeleting(null);
    } catch (e) {
      // A 409 comes back as "this item is still in use. Deactivate it instead."
      setActionError(toApiError(e).message);
    }
  }

  return (
    <div className="min-w-0 space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {searchText ? (
          <input
            type="search"
            aria-label={`Search ${noun}s`}
            className="input sm:max-w-xs"
            placeholder={`Search ${noun}s`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        ) : (
          <span />
        )}
        <button type="button" onClick={() => openForm(null)} className="btn-primary btn-sm w-full sm:w-auto">
          Add {noun}
        </button>
      </div>

      {crud.error ? (
        <div className="card flex flex-col items-start gap-3 p-6">
          <p className="text-body">{crud.error}</p>
          <button onClick={crud.reload} className="btn-outline btn-sm">
            Try again
          </button>
        </div>
      ) : crud.loading ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="skeleton h-14" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="card p-6">
          <p className="text-body">
            {query ? `No ${noun}s match “${query}”.` : `No ${noun}s yet. Use “Add ${noun}” to create the first one.`}
          </p>
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted">
                {columns.map((c) => (
                  <th key={c.header} scope="col" className={`px-4 py-3 ${c.className ?? ""}`}>
                    {c.header}
                  </th>
                ))}
                <th scope="col" className="px-4 py-3 text-right">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-t border-line align-middle">
                  {columns.map((c) => (
                    <td key={c.header} className={`px-4 py-3 ${c.className ?? ""}`}>
                      {c.cell(row)}
                    </td>
                  ))}
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <button type="button" onClick={() => openForm(row)} className="btn-ghost btn-sm">
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        clearErrors();
                        setDeleting(row);
                      }}
                      className="btn-ghost btn-sm text-red-700"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={editing !== null}
        title={editing?.row ? `Edit ${noun}` : `Add ${noun}`}
        onClose={() => setEditing(null)}
        wide={wide}
      >
        {editing && (
          <RecordForm
            key={editing.row?.id ?? "new"}
            fields={fields}
            row={editing.row as unknown as Values | null}
            defaults={defaults}
            submitLabel={editing.row ? "Save changes" : `Add ${noun}`}
            busy={crud.saving}
            apiError={actionError}
            fieldErrors={fieldErrors}
            onSubmit={handleSubmit}
            onCancel={() => setEditing(null)}
          />
        )}
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        title={`Delete this ${noun}?`}
        message={`This can't be undone. ${noun.charAt(0).toUpperCase() + noun.slice(1)}s that are used by products or variants can't be deleted until those are changed.`}
        busy={crud.saving}
        error={actionError}
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}