"use client";

// components/admin/Configurations.tsx
// Customer inquiries, inquiry types (the contact form's dropdown) and business info
// (contact details + opening hours).

import { useCallback, useMemo, useState } from "react";
import { adminApi } from "@/lib/api";
import { useAdminCrud, useAdminInfo } from "@/hooks/useAdmin";
import { toApiError } from "@/hooks/useApi";
import { refName } from "@/components/admin/CrudPanel";
import { Badge, ConfirmDialog, Modal, Notice, PageHeader, Tabs, fmtDate } from "@/components/admin/ui";
import type {
  AdminInfo, AdminInquiry, AdminInquiryType, InfoInput, InquiryTypeInput, InquiryUpdateInput,
} from "@/types/admin";

type Tab = "inquiries" | "types" | "info";

/** useAdminCrud writes throw an ApiError; this turns that into a message to display. */
function useActionRunner() {
  const [error, setError] = useState<string | null>(null);
  const clear = useCallback(() => setError(null), []);
  const run = useCallback(async (fn: () => Promise<unknown>) => {
    setError(null);
    try {
      await fn();
      return true;
    } catch (e) {
      setError(toApiError(e).message);
      return false;
    }
  }, []);
  return { error, clear, run };
}

/* ============================== Inquiries ============================== */

function InquiriesPanel() {
  // Admin can read, archive (PATCH is_active) and delete. Guests create them through the storefront.
  const crud = useAdminCrud<AdminInquiry, never, InquiryUpdateInput>(adminApi.inquiry);
  const types = useAdminCrud<AdminInquiryType, InquiryTypeInput>(adminApi.inquiryType);
  const action = useActionRunner();

  const [filter, setFilter] = useState<"open" | "handled" | "all">("open");
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<AdminInquiry | null>(null);

  const typeName = (id: string) => refName(id, types.items);

  // is_active = still open. "Handled" sets it to false.
  const rows = useMemo(
    () =>
      [...crud.items]
        .sort((a, b) => (b.created_on ?? "").localeCompare(a.created_on ?? ""))
        .filter((i) => (filter === "all" ? true : filter === "open" ? i.is_active : !i.is_active)),
    [crud.items, filter]
  );
  const viewing = crud.items.find((i) => i.id === viewingId) ?? null;
  const openCount = crud.items.filter((i) => i.is_active).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter inquiries">
        {(
          [
            ["open", `Open (${openCount})`],
            ["handled", `Handled (${crud.items.length - openCount})`],
            ["all", "All"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={filter === id}
            onClick={() => setFilter(id)}
            className={`chip cursor-pointer transition-colors ${
              filter === id ? "border-secondary bg-secondary text-primary" : "hover:border-secondary"
            }`}
          >
            {label}
          </button>
        ))}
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
          <p className="text-body">{filter === "open" ? "No open inquiries. You're all caught up." : "No inquiries to show."}</p>
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted">
                <th scope="col" className="px-4 py-3">From</th>
                <th scope="col" className="px-4 py-3">Type</th>
                <th scope="col" className="px-4 py-3">Received</th>
                <th scope="col" className="px-4 py-3">Status</th>
                <th scope="col" className="px-4 py-3 text-right"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((i) => (
                <tr key={i.id} className="border-t border-line align-middle">
                  <td className="px-4 py-3">
                    <p className="font-medium">{i.name}</p>
                    <p className="text-small">{i.phone_number || i.email || "—"}</p>
                  </td>
                  <td className="px-4 py-3">{typeName(i.enquiry_type)}</td>
                  <td className="whitespace-nowrap px-4 py-3">{fmtDate(i.created_on)}</td>
                  <td className="px-4 py-3">
                    <Badge tone={i.is_active ? "warning" : "success"}>{i.is_active ? "Open" : "Handled"}</Badge>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        action.clear();
                        setViewingId(i.id);
                      }}
                      className="btn-ghost btn-sm"
                    >
                      View
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        action.clear();
                        setDeleting(i);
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

      <Modal open={viewing !== null} title="Inquiry" onClose={() => setViewingId(null)} wide>
        {viewing && (
          <div className="space-y-5">
            <dl className="grid gap-4 text-[13px] sm:grid-cols-2">
              {[
                ["Name", viewing.name],
                ["Company", viewing.company],
                ["Type", typeName(viewing.enquiry_type)],
                ["Received", fmtDate(viewing.created_on)],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="label">{k}</dt>
                  <dd>{v || "—"}</dd>
                </div>
              ))}
              <div>
                <dt className="label">Phone</dt>
                <dd>
                  {viewing.phone_number ? (
                    <a href={`tel:${viewing.phone_number.replace(/[^\d+]/g, "")}`} className="underline">
                      {viewing.phone_number}
                    </a>
                  ) : (
                    "—"
                  )}
                </dd>
              </div>
              <div>
                <dt className="label">Email</dt>
                <dd>
                  {viewing.email ? (
                    <a href={`mailto:${viewing.email}`} className="break-all underline">
                      {viewing.email}
                    </a>
                  ) : (
                    "—"
                  )}
                </dd>
              </div>
            </dl>

            <div>
              <p className="label">Message</p>
              <p className="whitespace-pre-wrap rounded-lg bg-primary-muted p-4 text-[13px] leading-relaxed">
                {viewing.message || "—"}
              </p>
            </div>

            {action.error && <Notice>{action.error}</Notice>}

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setViewingId(null)} className="btn-outline btn-sm">
                Close
              </button>
              <button
                type="button"
                disabled={crud.saving}
                onClick={() => action.run(() => crud.update(viewing.id, { is_active: !viewing.is_active }))}
                className="btn-secondary btn-sm"
              >
                {viewing.is_active ? "Mark as handled" : "Reopen"}
              </button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        title="Delete this inquiry?"
        message="This can't be undone."
        busy={crud.saving}
        error={action.error}
        onConfirm={async () => {
          if (deleting && (await action.run(() => crud.remove(deleting.id)))) setDeleting(null);
        }}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}

/* ============================ Inquiry types ============================ */

/** The options in the storefront contact form's "What is your enquiry about?" dropdown. */
function InquiryTypesPanel() {
  const crud = useAdminCrud<AdminInquiryType, InquiryTypeInput>(adminApi.inquiryType);
  const action = useActionRunner();

  const [newName, setNewName] = useState("");
  const [editing, setEditing] = useState<AdminInquiryType | null>(null);
  const [editName, setEditName] = useState("");
  const [deleting, setDeleting] = useState<AdminInquiryType | null>(null);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const name = newName.trim();
    if (!name) return;
    if (await action.run(() => crud.create({ name }))) setNewName("");
  }

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    const name = editName.trim();
    if (!editing || !name) return;
    if (await action.run(() => crud.update(editing.id, { name }))) setEditing(null);
  }

  return (
    <div className="max-w-2xl space-y-4">
      <form onSubmit={add} className="card flex flex-col gap-3 p-5 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label htmlFor="type-name" className="label">New inquiry type</label>
          <input
            id="type-name"
            className="input"
            value={newName}
            maxLength={50}
            placeholder="e.g. Quote request"
            onChange={(e) => {
              setNewName(e.target.value);
              action.clear();
            }}
          />
        </div>
        <button type="submit" disabled={crud.saving || !newName.trim()} className="btn-secondary btn-sm">
          {crud.saving ? "Saving…" : "Add type"}
        </button>
      </form>

      {action.error && !editing && !deleting && <Notice>{action.error}</Notice>}

      {crud.error ? (
        <div className="card flex flex-col items-start gap-3 p-6">
          <p className="text-body">{crud.error}</p>
          <button onClick={crud.reload} className="btn-outline btn-sm">Try again</button>
        </div>
      ) : crud.loading ? (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="skeleton h-14" />
          ))}
        </div>
      ) : crud.items.length === 0 ? (
        <div className="card p-6">
          <p className="text-body">No inquiry types yet. Add one above so visitors can pick it on the contact form.</p>
        </div>
      ) : (
        <ul className="card divide-y divide-line">
          {crud.items.map((t) => (
            <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="flex items-center gap-3">
                <span className="text-[13px] font-medium">{t.name}</span>
                <Badge tone={t.is_active ? "success" : "warning"}>{t.is_active ? "Shown" : "Hidden"}</Badge>
              </div>
              <div className="flex gap-1">
                <button
                  type="button"
                  disabled={crud.saving}
                  onClick={() => action.run(() => crud.update(t.id, { is_active: !t.is_active }))}
                  className="btn-ghost btn-sm"
                >
                  {t.is_active ? "Hide" : "Show"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    action.clear();
                    setEditName(t.name);
                    setEditing(t);
                  }}
                  className="btn-ghost btn-sm"
                >
                  Rename
                </button>
                <button
                  type="button"
                  onClick={() => {
                    action.clear();
                    setDeleting(t);
                  }}
                  className="btn-ghost btn-sm text-red-700"
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal open={editing !== null} title="Rename inquiry type" onClose={() => setEditing(null)}>
        <form onSubmit={saveEdit} className="space-y-4">
          <div>
            <label htmlFor="type-edit" className="label">Name</label>
            <input
              id="type-edit"
              className="input"
              value={editName}
              maxLength={50}
              onChange={(e) => setEditName(e.target.value)}
            />
          </div>
          {action.error && <Notice>{action.error}</Notice>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditing(null)} className="btn-outline btn-sm">
              Cancel
            </button>
            <button type="submit" disabled={crud.saving || !editName.trim()} className="btn-secondary btn-sm">
              {crud.saving ? "Saving…" : "Save"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        title={`Delete "${deleting?.name ?? ""}"?`}
        message="If inquiries already use this type it can't be deleted. Hide it instead."
        busy={crud.saving}
        error={action.error}
        onConfirm={async () => {
          if (deleting && (await action.run(() => crud.remove(deleting.id)))) setDeleting(null);
        }}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}

/* ============================ Business info ============================ */

type WorkingDay = "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday" | "sunday";

const DAYS: { key: WorkingDay; label: string }[] = [
  { key: "monday", label: "Monday" },
  { key: "tuesday", label: "Tuesday" },
  { key: "wednesday", label: "Wednesday" },
  { key: "thursday", label: "Thursday" },
  { key: "friday", label: "Friday" },
  { key: "saturday", label: "Saturday" },
  { key: "sunday", label: "Sunday" },
];

type DayState = { open: string; close: string; closed: boolean };
type Hours = Record<WorkingDay, DayState>;

const DEFAULT_DAY: DayState = { open: "08:00", close: "17:00", closed: false };
const DEFAULT_HOURS: Hours = {
  monday: { ...DEFAULT_DAY },
  tuesday: { ...DEFAULT_DAY },
  wednesday: { ...DEFAULT_DAY },
  thursday: { ...DEFAULT_DAY },
  friday: { ...DEFAULT_DAY },
  saturday: { open: "09:00", close: "13:00", closed: false },
  sunday: { open: "09:00", close: "13:00", closed: true },
};

/** Reads saved hours. `legacy` is true when the saved JSON isn't in the per-day format this form writes. */
function parseHours(raw: AdminInfo["working_hrs"] | undefined): { hours: Hours; legacy: boolean } {
  const hours = Object.fromEntries(DAYS.map((d) => [d.key, { ...DEFAULT_HOURS[d.key] }])) as Hours;
  if (!raw || typeof raw !== "object" || Array.isArray(raw) || Object.keys(raw).length === 0) {
    return { hours, legacy: false };
  }
  let matched = 0;
  for (const { key } of DAYS) {
    const v = raw[key] as Partial<DayState> | null | undefined;
    if (v && typeof v === "object") {
      matched++;
      hours[key] = { open: v.open ?? hours[key].open, close: v.close ?? hours[key].close, closed: Boolean(v.closed) };
    }
  }
  return { hours, legacy: matched === 0 };
}

function InfoForm({
  info,
  save,
  saving,
}: {
  info: AdminInfo | null;
  save: (payload: InfoInput) => Promise<AdminInfo>;
  saving: boolean;
}) {
  const parsed = useMemo(() => parseHours(info?.working_hrs), [info]);
  const [phone, setPhone] = useState(info?.phone_number ?? "");
  const [whatsapp, setWhatsapp] = useState(info?.whatsapp_number ?? "");
  const [email, setEmail] = useState(info?.email ?? "");
  const [hours, setHours] = useState<Hours>(parsed.hours);
  const [problem, setProblem] = useState("");
  const [saved, setSaved] = useState(false);

  const setDay = (key: WorkingDay, part: Partial<DayState>) => {
    setSaved(false);
    setHours((h) => ({ ...h, [key]: { ...h[key], ...part } }));
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaved(false);
    if (!phone.trim() || !whatsapp.trim() || !email.trim()) return setProblem("Phone, WhatsApp and email are all required.");
    for (const d of DAYS) {
      const h = hours[d.key];
      if (!h.closed && h.open >= h.close) return setProblem(`${d.label}: closing time must be after opening time.`);
    }
    setProblem("");

    const payload: InfoInput = {
      phone_number: phone.trim(),
      whatsapp_number: whatsapp.trim(),
      email: email.trim(),
      working_hrs: Object.fromEntries(DAYS.map((d) => [d.key, hours[d.key]])),
    };
    try {
      await save(payload); // POST the first time, PATCH afterwards (the backend allows one record)
      setSaved(true);
    } catch (err) {
      setProblem(toApiError(err).message);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="card max-w-2xl space-y-6 p-5 sm:p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="info-phone" className="label">Phone number</label>
          <input id="info-phone" className="input" value={phone} onChange={(e) => { setPhone(e.target.value); setSaved(false); }} maxLength={20} placeholder="+254 700 000 000" />
        </div>
        <div>
          <label htmlFor="info-wa" className="label">WhatsApp number</label>
          <input id="info-wa" className="input" value={whatsapp} onChange={(e) => { setWhatsapp(e.target.value); setSaved(false); }} maxLength={20} placeholder="254700000000" />
          <p className="text-small mt-1.5">Include the country code. Used for the store&apos;s WhatsApp buttons.</p>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="info-email" className="label">Email</label>
          <input id="info-email" type="email" className="input" value={email} onChange={(e) => { setEmail(e.target.value); setSaved(false); }} placeholder="sales@example.com" />
        </div>
      </div>

      <fieldset className="space-y-2">
        <legend className="label">Opening hours</legend>
        {parsed.legacy && (
          <Notice tone="info">The saved hours use a different format. Saving will replace them with the schedule below.</Notice>
        )}
        <div className="divide-y divide-line rounded-lg border border-line">
          {DAYS.map((d) => {
            const h = hours[d.key];
            return (
              <div key={d.key} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2.5">
                <span className="w-24 text-[13px] font-medium">{d.label}</span>
                <label className="flex items-center gap-2 text-[13px]">
                  <input type="checkbox" checked={h.closed} onChange={(e) => setDay(d.key, { closed: e.target.checked })} className="size-4 accent-secondary" />
                  Closed
                </label>
                {!h.closed && (
                  <div className="flex items-center gap-2">
                    <input aria-label={`${d.label} opens`} type="time" value={h.open} onChange={(e) => setDay(d.key, { open: e.target.value })} className="input !w-auto !py-1.5" />
                    <span className="text-muted">to</span>
                    <input aria-label={`${d.label} closes`} type="time" value={h.close} onChange={(e) => setDay(d.key, { close: e.target.value })} className="input !w-auto !py-1.5" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </fieldset>

      {problem && <Notice>{problem}</Notice>}
      {saved && <Notice tone="success">Business info saved. The storefront will show it on the next load.</Notice>}

      <div className="flex justify-end">
        <button type="submit" disabled={saving} className="btn-secondary btn-sm">
          {saving ? "Saving…" : "Save changes"}
        </button>
      </div>
    </form>
  );
}

function InfoPanel() {
  const { info, loading, saving, error, reload, save } = useAdminInfo();

  if (error) {
    return (
      <div className="card flex flex-col items-start gap-3 p-6">
        <p className="text-body">{error}</p>
        <button onClick={reload} className="btn-outline btn-sm">Try again</button>
      </div>
    );
  }
  if (loading) return <div className="skeleton h-96 max-w-2xl" />;
  // The key stays constant so the "saved" notice survives the first save (create -> info appears).
  return <InfoForm key="info" info={info} save={save} saving={saving} />;
}

/* ================================ Page ================================= */

export default function Configurations() {
  const [tab, setTab] = useState<Tab>("inquiries");

  return (
    <>
      <PageHeader
        title="Configurations"
        description="Customer inquiries, the types visitors can choose from, and the business details shown across the store."
      />
      <Tabs
        active={tab}
        onChange={(id) => setTab(id as Tab)}
        tabs={[
          { id: "inquiries", label: "Inquiries" },
          { id: "types", label: "Inquiry types" },
          { id: "info", label: "Business info" },
        ]}
      />
      {tab === "inquiries" && <InquiriesPanel />}
      {tab === "types" && <InquiryTypesPanel />}
      {tab === "info" && <InfoPanel />}
    </>
  );
}