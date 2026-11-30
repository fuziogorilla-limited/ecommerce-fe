"use client";

// components/store/Products.tsx
import Link from "next/link";
import { useState } from "react";
import { useBrands, useContactInfo, useProducts } from "@/hooks/useGuest";
import { formatMoney, mediaUrl } from "@/lib/site";
import type { GuestProduct } from "@/types/guest";

const ALL_BRANDS = "";

// eslint-disable-next-line @next/next/no-img-element
const Img = (props: React.ImgHTMLAttributes<HTMLImageElement>) => <img loading="lazy" alt="" {...props} />;

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`chip shrink-0 cursor-pointer gap-2 transition-colors ${
        active ? "border-secondary bg-secondary text-primary" : "hover:border-secondary"
      }`}
    >
      {children}
    </button>
  );
}

function ProductTile({ product, enquiryHref }: { product: GuestProduct; enquiryHref: string }) {
  const href = `/products/${product.id}`;
  const image = mediaUrl(product.image);

  return (
    <article className="card card-hover flex flex-col overflow-hidden">
      <Link href={href} className="block aspect-square overflow-hidden bg-secondary-soft">
        {image ? (
          <Img src={image} alt={product.name} className="size-full object-cover" />
        ) : (
          <div className="flex size-full items-center justify-center font-heading text-5xl font-bold text-secondary/25">
            {product.name.charAt(0)}
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col gap-3 p-4 sm:p-5">
        <div className="space-y-1">
          {product.brand_name && <p className="text-small">{product.brand_name}</p>}
          <h3 className="heading-3 line-clamp-1">
            <Link href={href} className="hover:underline">
              {product.name}
            </Link>
          </h3>
          <p className="text-small line-clamp-2">{product.description}</p>
        </div>

        <div className="mt-auto space-y-0.5">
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

        <div className="flex gap-2">
          <Link href={href} className="btn-secondary btn-sm flex-1">
            View options
          </Link>
          <a href={enquiryHref} target="_blank" rel="noopener noreferrer" className="btn-outline btn-sm flex-1">
            Enquire
          </a>
        </div>
      </div>
    </article>
  );
}

export default function Products() {
  const [brand, setBrand] = useState(ALL_BRANDS);
  const [page, setPage] = useState(1);

  const brands = useBrands();
  const { wa } = useContactInfo();
  // Filtering and paging happen on the server; previous results stay visible while the next load.
  const list = useProducts({ brand: brand || undefined, page });

  const brandOptions = brands.data ?? [];
  const activeBrand = brandOptions.find((b) => b.id === brand);

  function chooseBrand(id: string) {
    setBrand(id);
    setPage(1);
  }

  return (
    <section className="section">
      <div className="container-page">
        <div className="mb-8 space-y-3 sm:mb-10">
          <p className="eyebrow">Products</p>
          <h1 className="heading-1">
            {activeBrand ? activeBrand.name : "Everything your business needs."}
          </h1>
        </div>

        {/* Brand filter */}
        {brandOptions.length > 0 && (
          <div
            role="group"
            aria-label="Filter by brand"
            className="-mx-4 mb-8 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
          >
            <FilterChip active={brand === ALL_BRANDS} onClick={() => chooseBrand(ALL_BRANDS)}>
              All brands
            </FilterChip>
            {brandOptions.map((b) => (
              <FilterChip key={b.id} active={brand === b.id} onClick={() => chooseBrand(b.id)}>
                {b.name}
              </FilterChip>
            ))}
          </div>
        )}

        {list.error && list.items.length === 0 ? (
          <div className="card flex flex-col items-start gap-3 p-6">
            <p className="text-body">{list.error.message}</p>
            <button onClick={list.refetch} className="btn-outline btn-sm">
              Try again
            </button>
          </div>
        ) : list.loading && list.items.length === 0 ? (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="skeleton aspect-[3/4]" />
            ))}
          </div>
        ) : list.items.length === 0 ? (
          <div className="card flex flex-col items-start gap-3 p-6">
            <p className="text-body">
              {activeBrand ? `No ${activeBrand.name} products are available right now.` : "Products will appear here soon."}
            </p>
            {activeBrand && (
              <button onClick={() => chooseBrand(ALL_BRANDS)} className="btn-outline btn-sm">
                Show all brands
              </button>
            )}
          </div>
        ) : (
          <>
            <p className="text-small mb-4" aria-live="polite">
              {list.count} {list.count === 1 ? "product" : "products"}
            </p>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
              {list.items.map((p) => (
                <ProductTile
                  key={p.id}
                  product={p}
                  enquiryHref={wa(`Hello Fuzio Gorilla, I'm interested in ${p.name}.`)}
                />
              ))}
            </div>

            {(list.hasPrev || list.hasNext) && (
              <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={!list.hasPrev || list.loading}
                  onClick={() => setPage((p) => p - 1)}
                  className="btn-outline btn-sm"
                >
                  Previous
                </button>
                <span className="text-small">Page {page}</span>
                <button
                  type="button"
                  disabled={!list.hasNext || list.loading}
                  onClick={() => setPage((p) => p + 1)}
                  className="btn-outline btn-sm"
                >
                  Next
                </button>
              </nav>
            )}
          </>
        )}
      </div>
    </section>
  );
}