"use client";

// components/store/Cart.tsx
import Link from "next/link";
import { useMemo } from "react";
import { useCart, useProducts } from "@/hooks/useProducts";
import { formatKES } from "@/lib/site";
import type { CartItem, ProductCard, ProductVariant } from "@/types/products";

// eslint-disable-next-line @next/next/no-img-element
const Img = (props: React.ImgHTMLAttributes<HTMLImageElement>) => <img loading="lazy" alt="" {...props} />;

function nameOf(x: unknown): string | null {
  return x && typeof x === "object" && "name" in x ? String((x as { name: unknown }).name) : null;
}

interface Line {
  item: CartItem;
  variant: ProductVariant | null;
  product: ProductCard | null;
  unitPrice: number;
}

export default function Cart() {
  const cart = useCart();
  const { products, loading: productsLoading } = useProducts();

  const lines = useMemo<Line[]>(() => {
    const index = new Map<string, { variant: ProductVariant; product: ProductCard }>();
    products.forEach((p) => p.variants.forEach((v) => index.set(v.id, { variant: v, product: p })));

    return cart.items.map((item) => {
      const vid = typeof item.product_variant === "string" ? item.product_variant : item.product_variant.id;
      const hit = index.get(vid);
      return {
        item,
        variant: hit?.variant ?? null,
        product: hit?.product ?? null,
        unitPrice: hit ? Number(hit.variant.selling_price) : 0,
      };
    });
  }, [cart.items, products]);

  const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.item.quantity, 0);
  const loading = cart.loading || productsLoading;

  return (
    <section className="section">
      <div className="container-page">
        <div className="mb-8 space-y-3 sm:mb-10">
          <p className="eyebrow">Cart</p>
          <h1 className="heading-1">Your cart</h1>
        </div>

        {cart.error && (
          <p role="alert" className="text-body mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 !text-red-800">
            {cart.error}
          </p>
        )}

        {loading ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="skeleton h-28" />
            ))}
          </div>
        ) : lines.length === 0 ? (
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
              {lines.map(({ item, variant, product, unitPrice }) => {
                const stock = variant?.quantity ?? item.quantity;
                const label = [nameOf(variant?.color), nameOf(variant?.size)].filter(Boolean).join(" / ");

                return (
                  <li key={item.id} className="card flex gap-4 p-4 sm:p-5">
                    <Link
                      href={product ? `/products/${product.id}` : "/products"}
                      className="block size-20 shrink-0 overflow-hidden rounded-lg bg-secondary-soft sm:size-24"
                    >
                      {product?.image_url ? (
                        <Img src={product.image_url} alt={product.name} className="size-full object-cover" />
                      ) : (
                        <div className="flex size-full items-center justify-center font-heading text-3xl font-bold text-secondary/25">
                          {product?.name.charAt(0) ?? "?"}
                        </div>
                      )}
                    </Link>

                    <div className="flex flex-1 flex-col gap-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-0.5">
                          <h3 className="heading-3">{product?.name ?? "Unavailable product"}</h3>
                          {label && <p className="text-small">{label}</p>}
                          {variant?.description && <p className="text-small line-clamp-1">{variant.description}</p>}
                        </div>
                        <p className="font-semibold">{formatKES(unitPrice * item.quantity)}</p>
                      </div>

                      <div className="mt-auto flex items-center justify-between gap-3">
                        <div className="flex items-center rounded-full border border-line">
                          <button
                            type="button"
                            aria-label="Decrease quantity"
                            disabled={cart.busy || item.quantity <= 1}
                            onClick={() => cart.update(item.id, item.quantity - 1)}
                            className="size-9 text-base disabled:opacity-40"
                          >
                            −
                          </button>
                          <span className="w-8 text-center text-xs font-medium" aria-live="polite">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            aria-label="Increase quantity"
                            disabled={cart.busy || item.quantity >= stock}
                            onClick={() => cart.update(item.id, item.quantity + 1)}
                            className="size-9 text-base disabled:opacity-40"
                          >
                            +
                          </button>
                        </div>

                        <button
                          type="button"
                          disabled={cart.busy}
                          onClick={() => cart.remove(item.id)}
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
                <span className="text-muted">Items ({cart.count})</span>
                <span className="font-semibold">{formatKES(subtotal)}</span>
              </div>
              <p className="text-small">Delivery is calculated at checkout.</p>
              <Link href="/checkout" className="btn-primary w-full">
                Checkout
              </Link>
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