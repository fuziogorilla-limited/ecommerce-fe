"use client";

// components/store/Cart.tsx
// Every line, price and total here is computed by the backend (GET /guest/cart/).
// After each change the cart is re-fetched, so what you see is what checkout will charge.
import Link from "next/link";
import { useState } from "react";
import { useCart } from "@/hooks/useGuest";
import { toApiError } from "@/hooks/useApi";
import { formatMoney, mediaUrl } from "@/lib/site";

// eslint-disable-next-line @next/next/no-img-element
const Img = (props: React.ImgHTMLAttributes<HTMLImageElement>) => <img loading="lazy" alt="" {...props} />;

export default function Cart() {
  const cart = useCart();
  // Problems from a single action, shown on the line they belong to, e.g. "only 2 left in stock".
  const [rowErrors, setRowErrors] = useState<Record<string, string>>({});

  async function run(lineId: string, action: () => Promise<unknown>) {
    setRowErrors((e) => ({ ...e, [lineId]: "" }));
    try {
      await action();
    } catch (err) {
      setRowErrors((e) => ({ ...e, [lineId]: toApiError(err).message }));
    }
  }

  const { items } = cart;

  return (
    <section className="section">
      <div className="container-page">
        <div className="mb-8 space-y-3 sm:mb-10">
          <p className="eyebrow">Cart</p>
          <h1 className="heading-1">Your cart</h1>
        </div>

        {cart.error && !cart.cart ? (
          <div className="card flex flex-col items-start gap-3 p-6">
            <p className="text-body">{cart.error.message}</p>
            <button onClick={() => cart.refetch()} className="btn-outline btn-sm">
              Try again
            </button>
          </div>
        ) : cart.initialLoading || (!cart.cart && !cart.error) ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="skeleton h-28" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="card flex flex-col items-start gap-3 p-6">
            <p className="text-body">Your cart is empty.</p>
            <Link href="/products" className="btn-secondary btn-sm">
              Browse products
            </Link>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:gap-10">
            {/* Items */}
            <ul className="space-y-4">
              {items.map((line) => {
                const { variant } = line;
                const image = mediaUrl(line.product_image);
                const label = [variant.color_name, variant.size_name].filter(Boolean).join(" / ");
                const min = variant.moq ?? 1;
                const href = `/products/${variant.product}`;

                return (
                  <li key={line.id} className="card flex gap-4 p-4 sm:p-5">
                    <Link href={href} className="block size-20 shrink-0 overflow-hidden rounded-lg bg-secondary-soft sm:size-24">
                      {image ? (
                        <Img src={image} alt={line.product_name} className="size-full object-cover" />
                      ) : (
                        <div className="flex size-full items-center justify-center font-heading text-3xl font-bold text-secondary/25">
                          {line.product_name.charAt(0)}
                        </div>
                      )}
                    </Link>

                    <div className="flex flex-1 flex-col gap-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-0.5">
                          <h3 className="heading-3">{line.product_name}</h3>
                          {label && <p className="text-small">{label}</p>}
                          {variant.description && <p className="text-small line-clamp-1">{variant.description}</p>}
                          <p className="text-small">
                            {formatMoney(variant.final_unit_price)} each
                            {variant.moq ? ` · minimum order ${variant.moq}` : ""}
                          </p>
                        </div>
                        <p className="font-semibold">{formatMoney(line.line_total)}</p>
                      </div>

                      {(line.issue || rowErrors[line.id]) && (
                        <p role="alert" className="text-[12px] text-red-700">
                          {rowErrors[line.id] || line.issue}
                        </p>
                      )}

                      <div className="mt-auto flex items-center justify-between gap-3">
                        <div className="flex items-center rounded-full border border-line">
                          <button
                            type="button"
                            aria-label="Decrease quantity"
                            disabled={cart.mutating || line.quantity <= min}
                            onClick={() => run(line.id, () => cart.updateQuantity(line.id, line.quantity - 1))}
                            className="size-9 text-base disabled:opacity-40"
                          >
                            −
                          </button>
                          <span className="w-8 text-center text-xs font-medium" aria-live="polite">
                            {line.quantity}
                          </span>
                          <button
                            type="button"
                            aria-label="Increase quantity"
                            disabled={cart.mutating}
                            onClick={() => run(line.id, () => cart.updateQuantity(line.id, line.quantity + 1))}
                            className="size-9 text-base disabled:opacity-40"
                          >
                            +
                          </button>
                        </div>

                        <button
                          type="button"
                          disabled={cart.mutating}
                          onClick={() => run(line.id, () => cart.remove(line.id))}
                          className="btn-ghost btn-sm"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            {/* Summary */}
            <aside className="card h-fit space-y-4 p-5 sm:p-6 lg:sticky lg:top-28">
              <h2 className="heading-2">Order summary</h2>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted">Items ({cart.itemCount})</span>
                <span className="font-semibold">{formatMoney(cart.itemsTotal)}</span>
              </div>
              <p className="text-small">Delivery is calculated at checkout.</p>

              {cart.hasIssues && (
                <p role="alert" className="text-small !text-red-700">
                  Fix the highlighted items to continue.
                </p>
              )}

              {cart.canCheckout ? (
                <Link href="/checkout" className="btn-primary w-full">
                  Checkout
                </Link>
              ) : (
                <button type="button" disabled className="btn-primary w-full">
                  Checkout
                </button>
              )}
              <Link href="/products" className="btn-outline w-full">
                Continue shopping
              </Link>
            </aside>
          </div>
        )}
      </div>
    </section>
  );
}