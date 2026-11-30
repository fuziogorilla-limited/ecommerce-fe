"use client";

// components/store/Categories.tsx
// One category: its name and the products in it.
// Rendered by app/(store)/categories/[id]/page.tsx (the id is the category UUID in the URL).

import Link from "next/link";
import { useState } from "react";
import { useCategories, useProducts } from "@/hooks/useGuest";
import { formatMoney, mediaUrl } from "@/lib/site";
import type { GuestProduct } from "@/types/guest";

// eslint-disable-next-line @next/next/no-img-element
const Img = (props: React.ImgHTMLAttributes<HTMLImageElement>) => <img loading="lazy" alt="" {...props} />;

function ProductTile({ product }: { product: GuestProduct }) {
  const image = mediaUrl(product.image);
  return (
    <article className="group relative flex flex-col">
      <div className="aspect-[4/3] overflow-hidden rounded-xl bg-secondary-soft">
        {image ? (
          <Img src={image} alt="" className="size-full object-cover transition duration-500 group-hover:scale-105" />
        ) : (
          <div className="flex size-full items-center justify-center font-heading text-5xl font-bold text-secondary/25">
            {product.name.charAt(0)}
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-1 flex-col gap-1">
        <h3 className="heading-3 line-clamp-1">
          {/* stretched link: the whole card is clickable */}
          <Link href={`/products/${product.id}`} className="after:absolute after:inset-0 hover:underline">
            {product.name}
          </Link>
        </h3>
        <p className="text-small line-clamp-2">{product.description}</p>
        <p className="mt-auto pt-3 font-semibold">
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
    </article>
  );
}

export default function Categories({ id }: { id: string }) {
  const [page, setPage] = useState(1);

  const categories = useCategories();
  const products = useProducts({ category: id, page });

  const category = categories.data?.find((c) => c.id === id);
  // Categories finished loading and this id isn't one of them.
  const notFound = Boolean(categories.data) && !category;

  function goTo(next: number) {
    setPage(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <section className="section">
      <div className="container-page">
        <Link href="/products" className="link-arrow mb-6 inline-flex">
          All products
        </Link>

        <div className="mb-8 space-y-2 sm:mb-10">
          <p className="eyebrow">Category</p>
          {categories.loading && !category ? (
            <div className="skeleton h-10 w-64" />
          ) : (
            <h1 className="heading-1">{category?.name ?? "Category"}</h1>
          )}
          {!products.loading && !notFound && (
            <p className="text-body">
              {products.count} {products.count === 1 ? "product" : "products"}
            </p>
          )}
        </div>

        {notFound ? (
          <div className="card flex flex-col items-start gap-3 p-6">
            <p className="text-body">We couldn&apos;t find that category.</p>
            <Link href="/products" className="btn-secondary btn-sm">
              Browse all products
            </Link>
          </div>
        ) : products.error && products.items.length === 0 ? (
          <div className="card flex flex-col items-start gap-3 p-6">
            <p className="text-body">{products.error.message}</p>
            <button onClick={() => products.refetch()} className="btn-outline btn-sm">
              Try again
            </button>
          </div>
        ) : products.loading && products.items.length === 0 ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4 lg:gap-x-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="space-y-3">
                <div className="skeleton aspect-[4/3]" />
                <div className="skeleton h-4 w-2/3" />
                <div className="skeleton h-4 w-1/3" />
              </div>
            ))}
          </div>
        ) : products.items.length === 0 ? (
          <div className="card flex flex-col items-start gap-3 p-6">
            <p className="text-body">No products in this category yet.</p>
            <Link href="/products" className="btn-secondary btn-sm">
              Browse all products
            </Link>
          </div>
        ) : (
          <>
            {/* Previous results stay visible while the next page loads */}
            <div
              className={`grid grid-cols-2 gap-x-4 gap-y-8 transition-opacity lg:grid-cols-4 lg:gap-x-6 ${
                products.loading ? "opacity-60" : ""
              }`}
            >
              {products.items.map((p) => (
                <ProductTile key={p.id} product={p} />
              ))}
            </div>

            {(products.hasPrev || products.hasNext) && (
              <div className="mt-10 flex items-center justify-between gap-4">
                <button
                  type="button"
                  className="btn-outline btn-sm"
                  disabled={!products.hasPrev || products.loading}
                  onClick={() => goTo(page - 1)}
                >
                  Previous
                </button>
                <span className="text-small">Page {page}</span>
                <button
                  type="button"
                  className="btn-outline btn-sm"
                  disabled={!products.hasNext || products.loading}
                  onClick={() => goTo(page + 1)}
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}