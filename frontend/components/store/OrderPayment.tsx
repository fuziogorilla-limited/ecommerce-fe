"use client";

/**
 * components/store/OrderPayment.tsx
 * Order confirmation + M-Pesa payment, at /orders/[id]. Checkout redirects here after placing
 * the order, so a refresh or a "pay later" visit lands back on the same page.
 * Every amount comes from the backend; the M-Pesa prompt goes to the phone number on the order.
 */
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMpesaPayment, useOrder } from "@/hooks/useGuest";
import { formatMoney } from "@/lib/site";
import type { OrderStatus } from "@/types/guest";

/** 254712345678 / 0712345678 -> 0712 *** 678 */
function maskPhone(raw: string) {
  const d = raw.replace(/\D/g, "");
  const local = d.startsWith("254") ? `0${d.slice(3)}` : d;
  return local.length >= 10 ? `${local.slice(0, 4)} *** ${local.slice(-3)}` : raw;
}

const STATUS: Record<OrderStatus, { label: string; className: string }> = {
  pending: { label: "Awaiting payment", className: "bg-amber-50 text-amber-800" },
  paid: { label: "Paid", className: "bg-green-50 text-green-800" },
  shipped: { label: "Shipped", className: "bg-green-50 text-green-800" },
  delivered: { label: "Delivered", className: "bg-green-50 text-green-800" },
  cancelled: { label: "Cancelled", className: "bg-red-50 text-red-700" },
};

export default function OrderPayment() {
  const { id } = useParams<{ id: string }>();
  const { data: order, loading, error, refetch } = useOrder(id);

  // Only offer payment while the order is still pending.
  const pay = useMpesaPayment(order?.order_status === "pending" ? id : undefined, {
    onSuccess: () => refetch(), // the backend has set the order to "paid"
  });

  return (
    <section className="section">
      <div className="container-page">
        {loading && !order ? (
          <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:gap-10">
            <div className="skeleton h-72" />
            <div className="skeleton h-72" />
          </div>
        ) : error || !order ? (
          <div className="card flex flex-col items-start gap-3 p-6">
            <p className="text-body">
              {error?.isNotFound
                ? "We couldn't find this order. Orders can only be opened from the browser they were placed in."
                : error?.message ?? "Something went wrong."}
            </p>
            {error && !error.isNotFound ? (
              <button onClick={refetch} className="btn-outline btn-sm">
                Try again
              </button>
            ) : (
              <Link href="/products" className="btn-secondary btn-sm">
                Browse products
              </Link>
            )}
          </div>
        ) : (
          <>
            <div className="mb-8 flex flex-wrap items-end justify-between gap-3 sm:mb-10">
              <div className="space-y-3">
                <p className="eyebrow">Order #{order.id.slice(0, 8).toUpperCase()}</p>
                <h1 className="heading-1">
                  {order.order_status === "pending" && !pay.paid ? "Complete your payment" : "Your order"}
                </h1>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-[11px] font-medium uppercase tracking-[0.12em] ${
                  STATUS[pay.paid ? "paid" : order.order_status].className
                }`}
              >
                {STATUS[pay.paid ? "paid" : order.order_status].label}
              </span>
            </div>

            <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:gap-10">
              {/* Payment */}
              <div className="card h-fit space-y-5 p-5 sm:p-6" aria-live="polite">
                <h2 className="heading-2">Pay with M-Pesa</h2>

                {order.order_status === "cancelled" ? (
                  <p className="text-body">This order was cancelled, so it can no longer be paid.</p>
                ) : pay.paid || order.order_status !== "pending" ? (
                  <div className="space-y-2">
                    <p className="text-body font-semibold !text-green-700">Payment received. Thank you!</p>
                    {pay.payment?.mpesa_receipt_number && (
                      <p className="text-small">
                        M-Pesa receipt: <span className="font-mono font-medium">{pay.payment.mpesa_receipt_number}</span>
                      </p>
                    )}
                    <p className="text-small">
                      We&apos;ll contact you on {order.phone_number} to arrange delivery to {order.town},{" "}
                      {order.city_name}.
                    </p>
                  </div>
                ) : (
                  <>
                    {pay.phase === "idle" && (
                      <p className="text-body">
                        Pay <strong>{formatMoney(order.total_amount)}</strong>. We&apos;ll send a payment prompt to{" "}
                        <strong>{maskPhone(order.phone_number)}</strong>. Enter your M-Pesa PIN on your phone to finish.
                      </p>
                    )}

                    {pay.phase === "initiating" && <p className="text-body">Sending the M-Pesa prompt…</p>}

                    {pay.phase === "waiting" && (
                      <div className="flex items-start gap-3 rounded-lg border border-line bg-secondary-soft p-4">
                        <span className="mt-1 size-4 shrink-0 animate-spin rounded-full border-2 border-line border-t-secondary" />
                        <div className="space-y-1">
                          <p className="font-semibold">Check your phone</p>
                          <p className="text-small">
                            Enter your M-Pesa PIN on {maskPhone(pay.payment?.phone_number ?? order.phone_number)} to pay{" "}
                            {formatMoney(order.total_amount)}. Keep this page open; it updates on its own.
                          </p>
                        </div>
                      </div>
                    )}

                    {pay.phase === "failed" && (
                      <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-800">
                        {pay.error ?? "The payment was not completed."}
                      </p>
                    )}

                    {pay.phase === "timeout" && (
                      <div className="space-y-1 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] text-amber-900">
                        <p>We haven&apos;t heard back from M-Pesa yet.</p>
                        <p>
                          If you entered your PIN, the payment may still be processing.{" "}
                          <button type="button" onClick={pay.checkAgain} className="font-medium underline">
                            Check again
                          </button>
                        </p>
                      </div>
                    )}

                    {pay.canStart ? (
                      <button type="button" onClick={pay.start} className="btn-primary w-full">
                        {pay.phase === "idle" ? `Pay ${formatMoney(order.total_amount)}` : "Send the prompt again"}
                      </button>
                    ) : (
                      <button type="button" disabled className="btn-primary w-full">
                        Waiting for M-Pesa…
                      </button>
                    )}

                    <p className="text-small">
                      Didn&apos;t get a prompt? Make sure your phone is on and unlocked, then send it again.
                    </p>
                  </>
                )}
              </div>

              {/* Summary */}
              <aside className="card h-fit space-y-4 p-5 sm:p-6 lg:sticky lg:top-28">
                <h2 className="heading-2">Order summary</h2>

                <ul className="divide-y divide-line">
                  {order.items.map((item) => (
                    <li key={item.id} className="flex justify-between gap-3 py-3 text-sm">
                      <div className="min-w-0">
                        <p className="line-clamp-1 font-medium">{item.product_name}</p>
                        <p className="text-small">
                          {item.variant_label ? `${item.variant_label} · ` : ""}Qty {item.quantity}
                        </p>
                      </div>
                      <span className="shrink-0 font-medium">{formatMoney(item.subtotal)}</span>
                    </li>
                  ))}
                </ul>

                <div className="space-y-2 border-t border-line pt-4 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted">Items</span>
                    <span>{formatMoney(order.products_total)}</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-muted">
                      Delivery to {order.town}, {order.city_name}
                    </span>
                    <span className="shrink-0">{formatMoney(order.delivery_fee)}</span>
                  </div>
                  <div className="flex justify-between pt-2 text-base font-semibold">
                    <span>Total</span>
                    <span>{formatMoney(order.total_amount)}</span>
                  </div>
                </div>

                <Link href="/products" className="btn-outline w-full">
                  Continue shopping
                </Link>
              </aside>
            </div>
          </>
        )}
      </div>
    </section>
  );
}