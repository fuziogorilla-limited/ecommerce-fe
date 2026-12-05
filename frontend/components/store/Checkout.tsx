"use client";

// components/store/Checkout.tsx
// Delivery details + order summary. Every price comes from the backend: picking a city makes
// useCart re-fetch the cart with that city, which returns the delivery fee and the total.
// Placing the order sends the customer to /orders/<id>, where they pay with M-Pesa (STK Push).

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useCart, useCities, usePlaceOrder } from "@/hooks/useGuest";
import { formatMoney } from "@/lib/site";

const EMPTY = { first_name: "", last_name: "", email: "", phone_number: "", town: "" };
type FormState = typeof EMPTY;

function FieldError({ message }: { message?: string }) {
  return message ? (
    <p role="alert" className="mt-1 text-[12px] text-red-700">
      {message}
    </p>
  ) : null;
}

export default function Checkout() {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [city, setCity] = useState("");

  const cart = useCart({ cityId: city || undefined });
  const cities = useCities();
  const checkout = usePlaceOrder();
  const { fieldErrors, cartErrors, error, order } = checkout;
  const router = useRouter();

  const set = (key: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    try {
      const placed = await checkout.place({
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        email: form.email.trim(),
        phone_number: form.phone_number.trim(),
        town: form.town.trim(),
        city,
      });
      // replace, not push: "Back" from the payment page shouldn't land on an empty checkout.
      router.replace(`/orders/${placed.id}`);
    } catch {
      /* ApiError is exposed through fieldErrors / cartErrors / error below */
    }
  }

  // Not a validation problem (those show under the inputs): throttled, network, server error.
  const generalError = error && error.status !== 400 ? error.message : null;

  /* ------------------------------ Placed ------------------------------ */
  // Shown for a moment while the router moves to the payment page.
  if (order) {
    return (
      <section className="section">
        <div className="container-page max-w-xl">
          <div className="card space-y-4 p-6 sm:p-8">
            <p className="eyebrow">Order placed</p>
            <h1 className="heading-1">Thank you, {form.first_name || "friend"}.</h1>
            <p className="text-body">Taking you to M-Pesa payment…</p>
            <Link href={`/orders/${order.id}`} className="btn-primary">
              Continue to payment
            </Link>
          </div>
        </div>
      </section>
    );
  }

  /* ------------------------------- Page ------------------------------- */
  return (
    <section className="section">
      <div className="container-page">
        <div className="mb-8 space-y-3 sm:mb-10">
          <p className="eyebrow">Checkout</p>
          <h1 className="heading-1">Delivery details</h1>
        </div>

        {cart.initialLoading || (!cart.cart && !cart.error) ? (
          <div className="skeleton h-72" />
        ) : cart.error && !cart.cart ? (
          <div className="card flex flex-col items-start gap-3 p-6">
            <p className="text-body">{cart.error.message}</p>
            <button onClick={() => cart.refetch()} className="btn-outline btn-sm">
              Try again
            </button>
          </div>
        ) : cart.items.length === 0 ? (
          <div className="card flex flex-col items-start gap-3 p-6">
            <p className="text-body">Your cart is empty.</p>
            <Link href="/products" className="btn-secondary btn-sm">
              Browse products
            </Link>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:gap-10">
            {/* Form */}
            <form onSubmit={submit} className="card space-y-5 p-5 sm:p-6" noValidate>
              {(cartErrors.length > 0 || generalError) && (
                <div role="alert" className="space-y-1 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">
                  {cartErrors.map((m) => (
                    <p key={m}>{m}</p>
                  ))}
                  {generalError && <p>{generalError}</p>}
                  {cartErrors.length > 0 && (
                    <Link href="/cart" className="font-medium underline">
                      Review your cart
                    </Link>
                  )}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="first_name" className="label">First name</label>
                  <input id="first_name" className="input" autoComplete="given-name" required
                    value={form.first_name} onChange={set("first_name")} />
                  <FieldError message={fieldErrors.first_name} />
                </div>
                <div>
                  <label htmlFor="last_name" className="label">Last name</label>
                  <input id="last_name" className="input" autoComplete="family-name" required
                    value={form.last_name} onChange={set("last_name")} />
                  <FieldError message={fieldErrors.last_name} />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="email" className="label">Email</label>
                  <input id="email" type="email" className="input" autoComplete="email" required
                    value={form.email} onChange={set("email")} placeholder="you@example.com" />
                  <FieldError message={fieldErrors.email} />
                </div>
                <div>
                  <label htmlFor="phone_number" className="label">M-Pesa phone number</label>
                  <input id="phone_number" type="tel" className="input" autoComplete="tel" required
                    value={form.phone_number} onChange={set("phone_number")} placeholder="0712 345 678" />
                  <FieldError message={fieldErrors.phone_number} />
                  {!fieldErrors.phone_number && (
                    <p className="mt-1 text-small">We&apos;ll send the payment prompt to this number.</p>
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="city" className="label">City</label>
                  <select id="city" className="input" required value={city} onChange={(e) => setCity(e.target.value)}>
                    <option value="">Select a city</option>
                    {(cities.data ?? []).map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <FieldError message={fieldErrors.city} />
                </div>
                <div>
                  <label htmlFor="town" className="label">Town / area</label>
                  <input id="town" className="input" required value={form.town} onChange={set("town")}
                    placeholder="e.g. Ruiru, Kamakis" />
                  <FieldError message={fieldErrors.town} />
                </div>
              </div>

              <button
                type="submit"
                className="btn-primary w-full"
                disabled={checkout.pending || !city || !cart.canCheckout}
              >
                {checkout.pending ? "Placing order…" : "Place order & pay"}
              </button>
              {!city && <p className="text-small">Choose a city to see the delivery fee and total.</p>}
            </form>

            {/* Summary */}
            <aside className="card h-fit space-y-4 p-5 sm:p-6 lg:sticky lg:top-28">
              <h2 className="heading-2">Order summary</h2>

              <ul className="divide-y divide-line">
                {cart.items.map((line) => (
                  <li key={line.id} className="flex justify-between gap-3 py-3 text-sm">
                    <div className="min-w-0">
                      <p className="line-clamp-1 font-medium">{line.product_name}</p>
                      <p className="text-small">
                        {[line.variant.color_name, line.variant.size_name].filter(Boolean).join(" / ")}
                        {" · "}Qty {line.quantity}
                      </p>
                      {line.issue && <p className="text-[12px] text-red-700">{line.issue}</p>}
                    </div>
                    <span className="shrink-0 font-medium">{formatMoney(line.line_total)}</span>
                  </li>
                ))}
              </ul>

              <div className="space-y-2 border-t border-line pt-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted">Items ({cart.itemCount})</span>
                  <span>{formatMoney(cart.itemsTotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Delivery</span>
                  <span>{cart.deliveryFee !== null ? formatMoney(cart.deliveryFee) : "Select a city"}</span>
                </div>
                <div className="flex justify-between pt-2 text-base font-semibold">
                  <span>Total</span>
                  <span>{cart.total !== null ? formatMoney(cart.total) : "—"}</span>
                </div>
              </div>

              <p className="text-small">You&apos;ll pay with M-Pesa on the next step.</p>

              <Link href="/cart" className="btn-outline w-full">
                Edit cart
              </Link>
            </aside>
          </div>
        )}
      </div>
    </section>
  );
}