"use client";

// components/admin/Overview.tsx
// The business at a glance. Every figure comes from GET /inventory/overview/, already totalled
// by the backend. The only number work done here is scaling bar heights for the charts.

import Link from "next/link";
import { adminApi } from "@/lib/api";
import { formatKES } from "@/lib/site";
import { useQuery } from "@/hooks/useApi";
import { Badge, PageHeader } from "@/components/admin/ui";
import type { AdminOverview } from "@/types/admin";

const money = (v: string) => (Number.isNaN(Number(v)) ? v : formatKES(Number(v)));
const ref = (id: string) => `#${id.slice(0, 8).toUpperCase()}`;
const ago = (iso: string) => new Date(iso).toLocaleString("en-KE", { dateStyle: "medium", timeStyle: "short" });

const STATUS_TONE: Record<string, "success" | "muted" | "warning" | "danger"> = {
  pending: "warning",
  paid: "success",
  shipped: "success",
  delivered: "muted",
  cancelled: "danger",
};

/* ------------------------------- Pieces ---------------------------------- */

function Kpi({ label, value, sub, href }: { label: string; value: string | number; sub?: string; href?: string }) {
  const body = (
    <div className="card h-full space-y-1 p-5">
      <p className="text-small">{label}</p>
      <p className="font-heading text-2xl font-bold sm:text-3xl">{value}</p>
      {sub && <p className="text-small">{sub}</p>}
    </div>
  );
  return href ? (
    <Link href={href} className="block transition-transform hover:-translate-y-0.5">
      {body}
    </Link>
  ) : (
    body
  );
}

function Panel({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="card space-y-4 p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="heading-3">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function DailyChart({ days }: { days: AdminOverview["orders"]["daily"] }) {
  const values = days.map((d) => Number(d.revenue));
  const max = Math.max(0, ...values);

  return (
    <div className="flex items-start gap-1.5" role="img" aria-label="Revenue for each of the last 14 days">
      {days.map((d, i) => {
        const height = max > 0 ? Math.max(4, (values[i] / max) * 100) : 4; // display scaling only
        const date = new Date(`${d.date}T00:00:00`);
        return (
          <div
            key={d.date}
            className="flex flex-1 flex-col items-center gap-1"
            title={`${date.toLocaleDateString("en-KE", { weekday: "short", day: "numeric", month: "short" })}: ${money(
              d.revenue
            )} · ${d.orders} ${d.orders === 1 ? "order" : "orders"}`}
          >
            <div className="flex h-32 w-full items-end">
              <div className="w-full rounded-t bg-secondary" style={{ height: `${height}%`, opacity: values[i] > 0 ? 1 : 0.15 }} />
            </div>
            <span className="text-[10px] text-muted">{date.getDate()}</span>
          </div>
        );
      })}
    </div>
  );
}

function StatusBars({ byStatus, total }: { byStatus: Record<string, number>; total: number }) {
  const order = ["pending", "paid", "shipped", "delivered", "cancelled"];
  const keys = [...order, ...Object.keys(byStatus).filter((k) => !order.includes(k))];
  return (
    <ul className="space-y-3">
      {keys.map((k) => {
        const n = byStatus[k] ?? 0;
        const pct = total > 0 ? (n / total) * 100 : 0;
        return (
          <li key={k} className="space-y-1">
            <div className="flex justify-between text-sm">
              <span className="capitalize">{k}</span>
              <span className="font-medium">{n}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-primary-muted">
              <div className="h-full rounded-full bg-secondary" style={{ width: `${pct}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/* -------------------------------- Page ----------------------------------- */

export default function Overview() {
  const q = useQuery((signal) => adminApi.overview({ signal }), "overview");
  const o = q.data;

  const refresh = (
    <button type="button" onClick={() => q.refetch()} disabled={q.loading} className="btn-outline btn-sm">
      {q.loading ? "Refreshing…" : "Refresh"}
    </button>
  );

  if (q.error && !o) {
    return (
      <>
        <PageHeader title="Overview" description="How the business is doing." />
        <div className="card flex flex-col items-start gap-3 p-6">
          <p className="text-body">{q.error.message}</p>
          <button onClick={() => q.refetch()} className="btn-outline btn-sm">
            Try again
          </button>
        </div>
      </>
    );
  }

  if (!o) {
    return (
      <>
        <PageHeader title="Overview" description="How the business is doing." />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="skeleton h-28" />
          ))}
        </div>
        <div className="skeleton mt-4 h-64" />
      </>
    );
  }

  const { orders, stock, inquiries } = o;

  return (
    <>
      <PageHeader title="Overview" description="How the business is doing." />

      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-small">Updated {ago(o.generated_at)}</p>
        {refresh}
      </div>

      {/* Headline numbers */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          label="Revenue, last 30 days"
          value={money(orders.last_30_days.revenue)}
          sub={`${orders.last_30_days.orders} orders`}
        />
        <Kpi
          label="Orders today"
          value={orders.today.orders}
          sub={`${money(orders.today.revenue)} revenue`}
        />
        <Kpi
          label="Waiting to be handled"
          value={orders.by_status.pending ?? 0}
          sub={`${money(orders.pending_value)} pending`}
          href="/admin/dashboard/orders"
        />
        <Kpi label="Open inquiries" value={inquiries.open} sub="From the contact form" />
      </div>

      {/* Secondary numbers */}
      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Revenue, all time" value={money(orders.revenue)} sub={`${orders.total} orders in total`} />
        <Kpi label="Stock value (at cost)" value={money(stock.cost_value)} sub={`${stock.units} units on hand`} />
        <Kpi label="Stock value (at selling price)" value={money(stock.retail_value)} sub="If everything sold at list price" />
        <Kpi
          label="Stock alerts"
          value={stock.low_stock + stock.out_of_stock}
          sub={`${stock.low_stock} low · ${stock.out_of_stock} out of stock`}
          href="/admin/dashboard/inventory"
        />
      </div>

      {/* Charts */}
      <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Panel title="Revenue, last 14 days">
          <DailyChart days={orders.daily} />
          <p className="text-small">Counts paid, shipped and delivered orders. Hover a bar for the day&apos;s figures.</p>
        </Panel>

        <Panel title="Orders by status">
          <StatusBars byStatus={orders.by_status} total={orders.total} />
        </Panel>
      </div>

      {/* Lists */}
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel
          title="Recent orders"
          action={
            <Link href="/admin/dashboard/orders" className="link-arrow">
              All orders
            </Link>
          }
        >
          {orders.recent.length === 0 ? (
            <p className="text-body">No orders yet.</p>
          ) : (
            <ul className="divide-y divide-black/10">
              {orders.recent.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium">
                      {ref(r.id)} · {r.customer}
                    </p>
                    <p className="text-small">
                      {r.city ? `${r.city} · ` : ""}
                      {ago(r.added_on)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="font-semibold">{money(r.total_amount)}</span>
                    <Badge tone={STATUS_TONE[r.order_status] ?? "muted"}>
                      <span className="capitalize">{r.order_status}</span>
                    </Badge>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel
          title="Running low"
          action={
            <Link href="/admin/dashboard/inventory" className="link-arrow">
              Inventory
            </Link>
          }
        >
          {stock.low_stock_items.length === 0 ? (
            <p className="text-body">Nothing is running low. Stock levels look healthy.</p>
          ) : (
            <ul className="divide-y divide-black/10">
              {stock.low_stock_items.map((v) => (
                <li key={v.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium">{v.product}</p>
                    {v.label && <p className="text-small line-clamp-1">{v.label}</p>}
                  </div>
                  <Badge tone={v.quantity === 0 ? "danger" : "warning"}>
                    {v.quantity === 0 ? "Out of stock" : `${v.quantity} left`}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
          <p className="text-small">Shows variants with {stock.low_stock_threshold} or fewer units.</p>
        </Panel>
      </div>

      <div className="mt-4">
        <Panel title="Latest inquiries">
          {inquiries.recent.length === 0 ? (
            <p className="text-body">No open inquiries.</p>
          ) : (
            <ul className="divide-y divide-black/10">
              {inquiries.recent.map((i) => (
                <li key={i.id} className="space-y-1 py-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-medium">
                      {i.name} <span className="text-small font-normal">· {i.enquiry_type}</span>
                    </p>
                    <span className="text-small">{ago(i.created_on)}</span>
                  </div>
                  <p className="text-body line-clamp-2">{i.message}</p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}