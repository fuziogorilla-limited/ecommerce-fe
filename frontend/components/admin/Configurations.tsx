"use client";

// components/admin/Configurations.tsx
// Customer inquiries and business info (contact details + opening hours).

import { useMemo, useState } from "react";
import { inventoryApi } from "@/lib/api";
import { useAdminCrud, type AdminCrud } from "@/hooks/useProducts";
import { Badge, ConfirmDialog, Modal, Notice, PageHeader, Tabs, fmtDate } from "@/components/admin/ui";
import type { Info, InfoPayload, Inquiry, InquiryPayload, WorkingDay } from "@/types/products";

type Tab = "inquiries" | "info";

/* ============================== Inquiries ============================== */

function InquiriesPanel() {
  const crud = useAdminCrud<Inquiry, InquiryPayload>(inventoryApi.inquiries);
  const [filter, setFilter] = useState<"open" | "handled" | "all">("open");
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Inquiry | null>(null);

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
          <button onClick={crud.refetch} className="btn-outline btn-sm">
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
                  <td className="px-4 py-3">{i.enquiry_type || "—"}</td>
                  <td className="whitespace-nowrap px-4 py-3">{fmtDate(i.created_on)}</td>
                  <td className="px-4 py-3">
                    <Badge tone={i.is_active ? "warning" : "success"}>{i.is_active ? "Open" : "Handled"}</Badge>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <button type="button" onClick={() => setViewingId(i.id)} className="btn-ghost btn-sm">
                      View
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        crud.clearActionError();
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
                ["Type", viewing.enquiry_type],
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

            {crud.actionError && <Notice>{crud.actionError}</Notice>}

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setViewingId(null)} className="btn-outline btn-sm">
                Close
              </button>
              <button
                type="button"
                disabled={crud.busy}
                onClick={() => crud.update(viewing.id, { is_active: !viewing.is_active })}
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
        busy={crud.busy}
        error={crud.actionError}
        onConfirm={async () => {
          if (deleting && (await crud.remove(deleting.id))) setDeleting(null);
        }}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}

/* ============================ Business info ============================ */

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
function parseHours(raw: Info["working_hrs"] | undefined): { hours: Hours; legacy: boolean } {
  const hours = Object.fromEntries(DAYS.map((d) => [d.key, { ...DEFAULT_HOURS[d.key] }])) as Hours;
  if (!raw || typeof raw !== "object" || Array.isArray(raw) || Object.keys(raw).length === 0) {
    return { hours, legacy: false };
  }
  let matched = 0;
  for (const { key } of DAYS) {
    const v = raw[key];
    if (v && typeof v === "object") {
      matched++;
      hours[key] = { open: v.open ?? hours[key].open, close: v.close ?? hours[key].close, closed: Boolean(v.closed) };
    }
  }
  return { hours, legacy: matched === 0 };
}

function InfoForm({ info, crud }: { info: Info | null; crud: AdminCrud<Info, InfoPayload> }) {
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

    const payload: InfoPayload = {
      phone_number: phone.trim(),
      whatsapp_number: whatsapp.trim(),
      email: email.trim(),
      working_hrs: Object.fromEntries(DAYS.map((d) => [d.key, hours[d.key]])),
    };
    const ok = info ? await crud.update(info.id, payload) : await crud.create(payload);
    setSaved(ok);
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

      {(problem || crud.actionError) && <Notice>{problem || crud.actionError}</Notice>}
      {saved && <Notice tone="success">Business info saved. The storefront will show it on the next load.</Notice>}

      <div className="flex justify-end">
        <button type="submit" disabled={crud.busy} className="btn-secondary btn-sm">
          {crud.busy ? "Saving…" : "Save changes"}
        </button>
      </div>
    </form>
  );
}

function InfoPanel() {
  const crud = useAdminCrud<Info, InfoPayload>(inventoryApi.info);
  const info = crud.items[0] ?? null;

  if (crud.error) {
    return (
      <div className="card flex flex-col items-start gap-3 p-6">
        <p className="text-body">{crud.error}</p>
        <button onClick={crud.refetch} className="btn-outline btn-sm">Try again</button>
      </div>
    );
  }
  if (crud.loading) return <div className="skeleton h-96 max-w-2xl" />;
  return <InfoForm key={info?.id ?? "new"} info={info} crud={crud} />;
}

/* ================================ Page ================================= */

export default function Configurations() {
  const [tab, setTab] = useState<Tab>("inquiries");

  return (
    <>
      <PageHeader title="Configurations" description="Customer inquiries and the business details shown across the store." />
      <Tabs
        active={tab}
        onChange={(id) => setTab(id as Tab)}
        tabs={[
          { id: "inquiries", label: "Inquiries" },
          { id: "info", label: "Business info" },
        ]}
      />
      {tab === "inquiries" && <InquiriesPanel />}
      {tab === "info" && <InfoPanel />}
    </>
  );
}