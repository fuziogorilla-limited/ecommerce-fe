"use client";

// components/admin/Orders.tsx
// Every order placed on the storefront: search, filter by status, open one to see the customer,
// delivery details, every item and the totals, and move it through its statuses.
// All amounts are strings from the backend and are only displayed, never calculated.

import { useEffect, useState } from "react";
import { adminApi } from "@/lib/api";
import { formatKES } from "@/lib/site";
import { useAdminList } from "@/hooks/useAdmin";
import { useDebouncedValue, useMutation } from "@/hooks/useApi";
import { Badge, PageHeader } from "@/components/admin/ui";
import type { AdminOrder } from "@/types/admin";
import type { OrderStatus } from "@/types/guest";

const STATUSES: OrderStatus[] = ["pending", "paid", "shipped", "delivered", "cancelled"];

const TONE: Record<OrderStatus, "success" | "muted" | "warning" | "danger"> = {
  pending: "warning",
  paid: "success",
  shipped: "success",
  delivered: "muted",
  cancelled: "danger",
};

const money = (v: string) => (Number.isNaN(Number(v)) ? v : formatKES(Number(v)));
const ref = (id: string) => `#${id.slice(0, 8).toUpperCase()}`;
const when = (iso: string) => new Date(iso).toLocaleString("en-KE", { dateStyle: "medium", timeStyle: "short" });

/** Local Kenyan numbers (0712 345 678) become international (254712345678), which wa.me requires. */
function waHref(raw: string) {
  const d = raw.replace(/\D/g, "");
  return `https://wa.me/${/^0\d{9}$/.test(d) ? `254${d.slice(1)}` : d}`;
}

/* ------------------------------ Order drawer ------------------------------ */

function OrderDetail({
  order,
  onClose,
  onUpdated,
}: {
  order: AdminOrder;
  onClose: () => void;
  onUpdated: (o: AdminOrder) => void;
}) {
  const [next, setNext] = useState<OrderStatus>(order.order_status);
  useEffect(() => setNext(order.order_status), [order.order_status]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const update = useMutation((status: OrderStatus) => adminApi.order.update(order.id, { order_status: status }));

  async function save() {
    if (next === "cancelled" && !window.confirm("Cancel this order?")) return;
    try {
      const res = await update.run(next);
      onUpdated(res.data);
    } catch {
      /* shown below as update.error */
    }
  }

  const name = `${order.first_name} ${order.last_name}`.trim();

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={`Order ${ref(order.id)}`}>
      <button type="button" aria-label="Close" className="absolute inset-0 bg-black/40" onClick={onClose} />

      <div className="relative flex h-full w-full max-w-xl flex-col gap-6 overflow-y-auto bg-white p-5 shadow-xl sm:p-6">
        <header className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="heading-2">Order {ref(order.id)}</h2>
            <p className="text-small">Placed {when(order.added_on)}</p>
          </div>
          <div className="flex items-center gap-3">
            <Badge tone={TONE[order.order_status]}>
              <span className="capitalize">{order.order_status}</span>
            </Badge>
            <button type="button" onClick={onClose} className="rounded-lg border border-black/10 px-3 py-1.5 text-sm">
              Close
            </button>
          </div>
        </header>

        {/* Status */}
        <section className="space-y-3 rounded-xl border border-black/10 p-4">
          <h3 className="heading-3">Update status</h3>
          <div className="flex flex-col gap-3 sm:flex-row">
            <select className="input sm:flex-1" value={next} onChange={(e) => setNext(e.target.value as OrderStatus)}>
              {STATUSES.map((s) => (
                <option key={s} value={s} className="capitalize">
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn-primary"
              disabled={update.pending || next === order.order_status}
              onClick={save}
            >
              {update.pending ? "Saving…" : "Save status"}
            </button>
          </div>
          {update.error && (
            <p role="alert" className="text-[13px] text-red-700">
              {update.error.message}
            </p>
          )}
        </section>

        {/* Customer + delivery */}
        <section className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1 rounded-xl border border-black/10 p-4 text-sm">
            <h3 className="heading-3 mb-2">Customer</h3>
            <p className="font-medium">{name}</p>
            <p>
              <a href={`tel:${order.phone_number.replace(/[^\d+]/g, "")}`} className="hover:underline">
                {order.phone_number}
              </a>
            </p>
            <p>
              <a href={`mailto:${order.email}`} className="break-all hover:underline">
                {order.email}
              </a>
            </p>
            <a href={waHref(order.phone_number)} target="_blank" rel="noopener noreferrer" className="btn-outline btn-sm mt-2 inline-flex">
              WhatsApp customer
            </a>
          </div>

          <div className="space-y-1 rounded-xl border border-black/10 p-4 text-sm">
            <h3 className="heading-3 mb-2">Delivery</h3>
            <p className="font-medium">{order.city_name}</p>
            <p>{order.town}</p>
            <p className="text-small">Delivery fee {money(order.delivery_fee)}</p>
          </div>
        </section>

        {/* Items */}
        <section className="space-y-3">
          <h3 className="heading-3">Items ({order.items.length})</h3>
          <ul className="divide-y divide-black/10 rounded-xl border border-black/10">
            {order.items.map((item) => (
              <li key={item.id} className="flex justify-between gap-4 p-4 text-sm">
                <div className="min-w-0 space-y-0.5">
                  <p className="font-medium">{item.product_name}</p>
                  {item.variant_label && <p className="text-small">{item.variant_label}</p>}
                  <p className="text-small">
                    Qty {item.quantity} · {money(item.unit_price)}
                    {Number(item.unit_transport) > 0 ? ` + ${money(item.unit_transport)} transport` : ""} each
                  </p>
                </div>
                <p className="shrink-0 font-semibold">{money(item.subtotal)}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* Totals */}
        <section className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted">Products</span>
            <span>{money(order.products_total)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">Delivery</span>
            <span>{money(order.delivery_fee)}</span>
          </div>
          <div className="flex justify-between border-t border-black/10 pt-3 text-base font-semibold">
            <span>Total</span>
            <span>{money(order.total_amount)}</span>
          </div>
        </section>
      </div>
    </div>
  );
}

/* --------------------------------- Page ---------------------------------- */

export default function Orders() {
  const [status, setStatus] = useState<OrderStatus | "">("");
  const [text, setText] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<AdminOrder | null>(null);
  const search = useDebouncedValue(text);

  const q = useAdminList(adminApi.order, {
    page,
    page_size: 15,
    search: search || undefined,
    order_status: status || undefined,
  });

  function pickStatus(next: OrderStatus | "") {
    setStatus(next);
    setPage(1);
  }

  return (
    <>
      <PageHeader title="Orders" description="Everything customers have ordered. Open an order to see the full details." />

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
          {(["", ...STATUSES] as const).map((s) => (
            <button
              key={s || "all"}
              type="button"
              onClick={() => pickStatus(s)}
              aria-pressed={status === s}
              className={`chip cursor-pointer capitalize transition-colors ${
                status === s ? "!border-secondary !bg-secondary !text-primary" : "hover:bg-secondary-soft"
              }`}
            >
              {s || "All"}
            </button>
          ))}
        </div>

        <input
          className="input lg:w-72"
          type="search"
          placeholder="Search name, phone, email, town"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setPage(1);
          }}
          aria-label="Search orders"
        />
      </div>

      {q.error && q.items.length === 0 ? (
        <div className="card flex flex-col items-start gap-3 p-6">
          <p className="text-body">{q.error.message}</p>
          <button onClick={() => q.refetch()} className="btn-outline btn-sm">
            Try again
          </button>
        </div>
      ) : q.loading && q.items.length === 0 ? (
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="skeleton h-14" />
          ))}
        </div>
      ) : q.items.length === 0 ? (
        <div className="card p-6">
          <p className="text-body">{search || status ? "No orders match your filters." : "No orders yet."}</p>
        </div>
      ) : (
        <>
          <div className={`card overflow-x-auto transition-opacity ${q.loading ? "opacity-60" : ""}`}>
            <table className="w-full min-w-[44rem] text-left text-sm">
              <thead className="border-b border-black/10 text-[12px] uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">Order</th>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Delivery</th>
                  <th className="px-4 py-3 font-medium">Items</th>
                  <th className="px-4 py-3 font-medium">Total</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-black/10">
                {q.items.map((o) => (
                  <tr key={o.id} className="cursor-pointer hover:bg-primary-muted" onClick={() => setSelected(o)}>
                    <td className="px-4 py-3">
                      <p className="font-medium">{ref(o.id)}</p>
                      <p className="text-small whitespace-nowrap">{when(o.added_on)}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium">
                        {o.first_name} {o.last_name}
                      </p>
                      <p className="text-small">{o.phone_number}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p>{o.city_name}</p>
                      <p className="text-small">{o.town}</p>
                    </td>
                    <td className="px-4 py-3">{o.items.length}</td>
                    <td className="whitespace-nowrap px-4 py-3 font-semibold">{money(o.total_amount)}</td>
                    <td className="px-4 py-3">
                      <Badge tone={TONE[o.order_status]}>
                        <span className="capitalize">{o.order_status}</span>
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        className="btn-outline btn-sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelected(o);
                        }}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex items-center justify-between gap-4">
            <p className="text-small">
              {q.count} {q.count === 1 ? "order" : "orders"}
            </p>
            {q.pageCount > 1 && (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  className="btn-outline btn-sm"
                  disabled={!q.hasPrev || q.loading}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </button>
                <span className="text-small">
                  Page {q.page} of {q.pageCount}
                </span>
                <button
                  type="button"
                  className="btn-outline btn-sm"
                  disabled={!q.hasNext || q.loading}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </button>
              </div>
            )}
          </div>
        </>
      )}

      {selected && (
        <OrderDetail
          order={selected}
          onClose={() => setSelected(null)}
          onUpdated={(o) => {
            setSelected(o);
            q.refetch();
          }}
        />
      )}
    </>
  );
}