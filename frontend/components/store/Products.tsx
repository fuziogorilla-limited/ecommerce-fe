"use client";

// components/store/Products.tsx
import Link from "next/link";
import { ALL_BRANDS, useCatalogue } from "@/hooks/useProducts";
import { WHATSAPP, formatKES } from "@/lib/site";
import type { ProductCard } from "@/types/products";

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

function ProductTile({ product, brandName }: { product: ProductCard; brandName: string | null }) {
  const href = `/products/${product.id}`;
  const variantCount = product.variants.length;

  return (
    <article className="card card-hover flex flex-col overflow-hidden">
      <Link href={href} className="block aspect-square overflow-hidden bg-secondary-soft">
        {product.image_url ? (
          <Img src={product.image_url} alt={product.name} className="size-full object-cover" />
        ) : (
          <div className="flex size-full items-center justify-center font-heading text-5xl font-bold text-secondary/25">
            {product.name.charAt(0)}
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col gap-3 p-4 sm:p-5">
        <div className="space-y-1">
          {brandName && <p className="text-small">{brandName}</p>}
          <h3 className="heading-3 line-clamp-1">
            <Link href={href} className="hover:underline">
              {product.name}
            </Link>
          </h3>
          <p className="text-small line-clamp-2">{product.description}</p>
        </div>

        <div className="mt-auto space-y-0.5">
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
          {variantCount > 0 && (
            <p className="text-small">
              {variantCount} {variantCount === 1 ? "option" : "options"} available
            </p>
          )}
        </div>

        <div className="flex gap-2">
          <Link href={href} className="btn-secondary btn-sm flex-1">
            View options
          </Link>
          <a
            href={WHATSAPP.product(product.name)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-outline btn-sm flex-1"
          >
            Enquire
          </a>
        </div>
      </div>
    </article>
  );
}

export default function Products() {
  const { products, total, brandOptions, selectedBrand, setBrand, brandName, loading, error, refetch } =
    useCatalogue();

  const activeBrand = brandOptions.find((b) => b.id === selectedBrand);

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
            <FilterChip active={selectedBrand === ALL_BRANDS} onClick={() => setBrand(ALL_BRANDS)}>
              All brands
              <span className="text-small opacity-70">{total}</span>
            </FilterChip>
            {brandOptions.map((b) => (
              <FilterChip key={b.id} active={selectedBrand === b.id} onClick={() => setBrand(b.id)}>
                {b.name}
                <span className="text-small opacity-70">{b.count}</span>
              </FilterChip>
            ))}
          </div>
        )}

        {error ? (
          <div className="card flex flex-col items-start gap-3 p-6">
            <p className="text-body">{error}</p>
            <button onClick={refetch} className="btn-outline btn-sm">
              Try again
            </button>
          </div>
        ) : loading ? (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="skeleton aspect-[3/4]" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="card flex flex-col items-start gap-3 p-6">
            <p className="text-body">
              {activeBrand ? `No ${activeBrand.name} products are available right now.` : "Products will appear here soon."}
            </p>
            {activeBrand && (
              <button onClick={() => setBrand(ALL_BRANDS)} className="btn-outline btn-sm">
                Show all brands
              </button>
            )}
          </div>
        ) : (
          <>
            <p className="text-small mb-4" aria-live="polite">
              {products.length} {products.length === 1 ? "product" : "products"}
            </p>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
              {products.map((p) => (
                <ProductTile key={p.id} product={p} brandName={brandName(p)} />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}