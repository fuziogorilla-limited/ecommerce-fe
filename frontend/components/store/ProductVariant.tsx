"use client";

// components/store/ProductVariants.tsx
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { useCart, useContactInfo, useProduct } from "@/hooks/useGuest";
import { toApiError } from "@/hooks/useApi";
import { formatKES, formatMoney, mediaUrl } from "@/lib/site";
import type { GuestProductVariant } from "@/types/guest";

const MAX_QTY = 999;

// eslint-disable-next-line @next/next/no-img-element
const Img = (props: React.ImgHTMLAttributes<HTMLImageElement>) => <img loading="lazy" alt="" {...props} />;

/* ------------------------------ Helpers ----------------------------- */

function prettyKey(key: string) {
  const s = key.replace(/[_-]/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function prettyValue(v: unknown) {
  if (typeof v === "boolean") return v ? "Yes" : "No";
  if (v !== null && typeof v === "object") return JSON.stringify(v);
  return String(v ?? "");
}

/* ---------------------------- Variant card -------------------------- */

function VariantCard({
  variant,
  enquiryHref,
  inCart,
  busy,
  onAdd,
}: {
  variant: GuestProductVariant;
  enquiryHref: string;
  inCart: number;
  busy: boolean;
  onAdd: (variantId: string, quantity: number) => Promise<void>;
}) {
  // Exact stock is private, so the backend decides whether a quantity is available.
  // The minimum order quantity is public, so the stepper starts from it.
  const min = variant.moq ?? 1;
  const [qty, setQty] = useState(min);
  const [adding, setAdding] = useState(false);

  const soldOut = !variant.in_stock;
  const color = variant.color_name;
  const size = variant.size_name;
  const specs = Object.entries(variant.specifications ?? {});

  async function handleAdd() {
    setAdding(true);
    await onAdd(variant.id, qty);
    setAdding(false);
  }

  return (
    <article className="card flex flex-col gap-4 p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {color && <span className="chip">{color}</span>}
          {size && <span className="chip">{size}</span>}
          {!color && !size && <span className="chip">Standard</span>}
        </div>
        {variant.promote && (
          <span className="rounded-full bg-tertiary-soft px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.12em] text-secondary">
            Popular
          </span>
        )}
      </div>

      {variant.description && <p className="text-body">{variant.description}</p>}

      {specs.length > 0 && (
        <dl className="divide-y divide-line rounded-lg border border-line text-[12px]">
          {specs.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 px-3 py-2">
              <dt className="text-muted">{prettyKey(k)}</dt>
              <dd className="text-right font-medium">{prettyValue(v)}</dd>
            </div>
          ))}
        </dl>
      )}

      <div className="mt-auto space-y-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            {/* Price per unit as the customer pays it (selling price plus per-unit transport). */}
            <p className="text-lg font-semibold">{formatMoney(variant.final_unit_price)}</p>
            {variant.added_transport ? (
              <p className="text-small">Includes {formatKES(variant.added_transport)} transport per unit</p>
            ) : null}
          </div>
          <p className={`text-small ${soldOut ? "text-red-700" : ""}`}>{soldOut ? "Out of stock" : "In stock"}</p>
        </div>

        {variant.moq ? <p className="text-small">Minimum order: {variant.moq}</p> : null}

        {inCart > 0 && (
          <p className="text-small">
            {inCart} in your cart ·{" "}
            <Link href="/cart" className="font-medium text-secondary underline">
              View cart
            </Link>
          </p>
        )}

        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-full border border-line">
            <button
              type="button"
              aria-label="Decrease quantity"
              onClick={() => setQty((q) => Math.max(min, q - 1))}
              disabled={soldOut || qty <= min}
              className="size-9 text-base disabled:opacity-40"
            >
              −
            </button>
            <span className="w-8 text-center text-xs font-medium" aria-live="polite">
              {soldOut ? 0 : qty}
            </span>
            <button
              type="button"
              aria-label="Increase quantity"
              onClick={() => setQty((q) => Math.min(MAX_QTY, q + 1))}
              disabled={soldOut || qty >= MAX_QTY}
              className="size-9 text-base disabled:opacity-40"
            >
              +
            </button>
          </div>

          <button
            type="button"
            onClick={handleAdd}
            disabled={soldOut || busy || adding}
            className="btn-primary btn-sm flex-1"
          >
            {adding ? "Adding…" : "Add to cart"}
          </button>
        </div>

        <a href={enquiryHref} target="_blank" rel="noopener noreferrer" className="btn-outline btn-sm w-full">
          Enquire on WhatsApp
        </a>
      </div>
    </article>
  );
}

/* -------------------------------- Page ------------------------------ */

export default function ProductVariants() {
  const { id } = useParams<{ id: string }>();
  const { data: product, loading, error, refetch } = useProduct(id);
  const cart = useCart();
  const { wa } = useContactInfo();
  const [addError, setAddError] = useState<string | null>(null);

  // The backend checks stock and minimum order quantity, and says what is wrong, e.g.
  // "Phone X: only 3 left in stock. You already have 2 in your cart."
  async function addToCart(variantId: string, quantity: number) {
    setAddError(null);
    try {
      await cart.add(variantId, quantity);
    } catch (e) {
      setAddError(toApiError(e).message);
    }
  }

  const variants = product?.variants ?? [];
  const image = product ? mediaUrl(product.image) : null;
  const notFound = error?.isNotFound ?? false;

  return (
    <section className="section">
      <div className="container-page">
        <div className="mb-8 flex items-center justify-between gap-4">
          <Link href="/products" className="link-arrow">
            ← All products
          </Link>
          {cart.itemCount > 0 && (
            <Link href="/cart" className="link-arrow">
              Cart ({cart.itemCount})
            </Link>
          )}
        </div>

        {notFound || (!loading && !error && !product) ? (
          <div className="card flex flex-col items-start gap-3 p-6">
            <p className="text-body">This product is no longer available.</p>
            <Link href="/products" className="btn-secondary btn-sm">
              Browse products
            </Link>
          </div>
        ) : error ? (
          <div className="card flex flex-col items-start gap-3 p-6">
            <p className="text-body">{error.message}</p>
            <button onClick={refetch} className="btn-outline btn-sm">
              Try again
            </button>
          </div>
        ) : loading || !product ? (
          <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            <div className="skeleton aspect-square" />
            <div className="space-y-4">
              <div className="skeleton h-8 w-2/3" />
              <div className="skeleton h-24" />
            </div>
          </div>
        ) : (
          <>
            {/* Product summary */}
            <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-14">
              <div className="aspect-square overflow-hidden rounded-(--radius-card) border border-line bg-secondary-soft">
                {image ? (
                  <Img src={image} alt={product.name} className="size-full object-cover" />
                ) : (
                  <div className="flex size-full items-center justify-center font-heading text-7xl font-bold text-secondary/25">
                    {product.name.charAt(0)}
                  </div>
                )}
              </div>

              <div className="space-y-4 lg:pt-4">
                {product.brand_name && <p className="eyebrow">{product.brand_name}</p>}
                <h1 className="heading-1">{product.name}</h1>
                <p className="text-lead max-w-xl">{product.description}</p>
                <p className="font-semibold">
                  {product.min_price ? (
                    <>
                      <span className="text-small font-normal">From </span>
                      {formatMoney(product.min_price)}
                    </>
                  ) : (
                    <span className="text-small">Price on request</span>
                  )}
                </p>
              </div>
            </div>

            {/* Variants */}
            <div className="mt-12 space-y-6 sm:mt-16">
              <h2 className="heading-2">
                {variants.length > 1 ? "Choose an option" : "Available option"}
              </h2>

              {addError && (
                <p role="alert" className="text-body rounded-lg border border-red-200 bg-red-50 px-4 py-3 !text-red-800">
                  {addError}
                </p>
              )}

              {variants.length === 0 ? (
                <div className="card flex flex-col items-start gap-3 p-6">
                  <p className="text-body">No options are listed for this product yet. Ask us for availability and pricing.</p>
                  <a
                    href={wa(`Hello Fuzio Gorilla, I'm interested in ${product.name}.`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary btn-sm"
                  >
                    Enquire on WhatsApp
                  </a>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
                  {variants.map((v) => {
                    const label = [v.color_name, v.size_name].filter(Boolean).join(" / ");
                    return (
                      <VariantCard
                        key={v.id}
                        variant={v}
                        enquiryHref={wa(
                          `Hello Fuzio Gorilla, I'm interested in ${label ? `${product.name} (${label})` : product.name}.`
                        )}
                        inCart={cart.lineFor(v.id)?.quantity ?? 0}
                        busy={cart.mutating}
                        onAdd={addToCart}
                      />
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}