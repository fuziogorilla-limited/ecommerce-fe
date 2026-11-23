"use client";

// components/store/ProductVariants.tsx
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { useCart, useProduct } from "@/hooks/useProducts";
import { WHATSAPP, formatKES } from "@/lib/site";
import type { ProductVariant } from "@/types/products";

const LOW_STOCK = 5;

// eslint-disable-next-line @next/next/no-img-element
const Img = (props: React.ImgHTMLAttributes<HTMLImageElement>) => <img loading="lazy" alt="" {...props} />;

/* ------------------------------ Helpers ----------------------------- */

// color / size arrive as a UUID or a nested { name } object
function nameOf(x: unknown): string | null {
  return x && typeof x === "object" && "name" in x ? String((x as { name: unknown }).name) : null;
}

function prettyKey(key: string) {
  const s = key.replace(/[_-]/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function prettyValue(v: string | number | boolean) {
  return typeof v === "boolean" ? (v ? "Yes" : "No") : String(v);
}

/* ---------------------------- Variant card -------------------------- */

function VariantCard({
  variant,
  productName,
  inCart,
  busy,
  onAdd,
}: {
  variant: ProductVariant;
  productName: string;
  inCart: number;
  busy: boolean;
  onAdd: (variantId: string, quantity: number) => Promise<void>;
}) {
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);

  const stock = variant.quantity;
  const soldOut = stock <= 0;
  const price = Number(variant.selling_price);
  const color = nameOf(variant.color);
  const size = nameOf(variant.size);
  const specs = Object.entries(variant.specifications ?? {});
  const label = [color, size].filter(Boolean).join(" / ");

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
          <p className="text-lg font-semibold">
            {Number.isNaN(price) ? <span className="text-small">Price on request</span> : formatKES(price)}
          </p>
          <p className={`text-small ${soldOut ? "text-red-700" : ""}`}>
            {soldOut ? "Out of stock" : stock <= LOW_STOCK ? `Only ${stock} left` : "In stock"}
          </p>
        </div>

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
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              disabled={soldOut || qty <= 1}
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
              onClick={() => setQty((q) => Math.min(stock, q + 1))}
              disabled={soldOut || qty >= stock}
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

        <a
          href={WHATSAPP.product(label ? `${productName} (${label})` : productName)}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-outline btn-sm w-full"
        >
          Enquire on WhatsApp
        </a>
      </div>
    </article>
  );
}

/* -------------------------------- Page ------------------------------ */

export default function ProductVariants() {
  const { id } = useParams<{ id: string }>();
  const { product, variants, brand, loading, error, refetch, notFound } = useProduct(id);
  const cart = useCart();

  const inCartFor = (variantId: string) =>
    cart.items
      .filter((i) => (typeof i.product_variant === "string" ? i.product_variant : i.product_variant.id) === variantId)
      .reduce((sum, i) => sum + i.quantity, 0);

  return (
    <section className="section">
      <div className="container-page">
        <div className="mb-8 flex items-center justify-between gap-4">
          <Link href="/products" className="link-arrow">
            ← All products
          </Link>
          {cart.count > 0 && (
            <Link href="/cart" className="link-arrow">
              Cart ({cart.count})
            </Link>
          )}
        </div>

        {error ? (
          <div className="card flex flex-col items-start gap-3 p-6">
            <p className="text-body">{error}</p>
            <button onClick={refetch} className="btn-outline btn-sm">
              Try again
            </button>
          </div>
        ) : loading ? (
          <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            <div className="skeleton aspect-square" />
            <div className="space-y-4">
              <div className="skeleton h-8 w-2/3" />
              <div className="skeleton h-24" />
            </div>
          </div>
        ) : notFound || !product ? (
          <div className="card flex flex-col items-start gap-3 p-6">
            <p className="text-body">This product is no longer available.</p>
            <Link href="/products" className="btn-secondary btn-sm">
              Browse products
            </Link>
          </div>
        ) : (
          <>
            {/* Product summary */}
            <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-14">
              <div className="aspect-square overflow-hidden rounded-(--radius-card) border border-line bg-secondary-soft">
                {product.image_url ? (
                  <Img src={product.image_url} alt={product.name} className="size-full object-cover" />
                ) : (
                  <div className="flex size-full items-center justify-center font-heading text-7xl font-bold text-secondary/25">
                    {product.name.charAt(0)}
                  </div>
                )}
              </div>

              <div className="space-y-4 lg:pt-4">
                {brand && <p className="eyebrow">{brand.name}</p>}
                <h1 className="heading-1">{product.name}</h1>
                <p className="text-lead max-w-xl">{product.description}</p>
                <p className="font-semibold">
                  {product.min_price !== null ? (
                    <>
                      <span className="text-small font-normal">From </span>
                      {formatKES(product.min_price)}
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

              {cart.error && (
                <p role="alert" className="text-body rounded-lg border border-red-200 bg-red-50 px-4 py-3 !text-red-800">
                  {cart.error}
                </p>
              )}

              {variants.length === 0 ? (
                <div className="card flex flex-col items-start gap-3 p-6">
                  <p className="text-body">No options are listed for this product yet. Ask us for availability and pricing.</p>
                  <a
                    href={WHATSAPP.product(product.name)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary btn-sm"
                  >
                    Enquire on WhatsApp
                  </a>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
                  {variants.map((v) => (
                    <VariantCard
                      key={v.id}
                      variant={v}
                      productName={product.name}
                      inCart={inCartFor(v.id)}
                      busy={cart.busy}
                      onAdd={(variantId, quantity) => cart.add({ product_variant: variantId, quantity })}
                    />
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}