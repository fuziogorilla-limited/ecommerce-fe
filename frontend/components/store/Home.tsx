"use client";

// components/store/Home.tsx
import Image from "next/image";
import Link from "next/link";
import { useCategories, useFeaturedProducts } from "@/hooks/useProducts";
import { WHATSAPP, formatKES, mediaUrl } from "@/lib/site";
import type { Category, ProductCard } from "@/types/products";

/* ------------------------------ Content ----------------------------- */

const HERO_POINTS = ["Supply", "Installation", "Project Support", "Delivery across Kenya"];

const STEPS = [
  { n: "01", title: "Supply", text: "Equipment, materials and consumables from established suppliers." },
  { n: "02", title: "Install", text: "Setup and implementation for applicable equipment and systems." },
  { n: "03", title: "Support", text: "Product selection, technical help and project coordination." },
];

const WHY = [
  { title: "One source", text: "Energy, machinery and supplies in one place." },
  { title: "Practical selection", text: "Suitability, specifications and value." },
  { title: "Technical capability", text: "Help with equipment and system selection." },
  { title: "Project ready", text: "From a single item to a full project." },
  { title: "Business focused", text: "Correct specs, quantities and quality." },
  { title: "Nationwide delivery", text: "Serving customers across Kenya." },
];

const INDUSTRIES = [
  "Construction",
  "Manufacturing",
  "Energy & Solar",
  "Logistics & Warehousing",
  "Automotive",
  "Agriculture",
  "Hospitality",
  "Offices & Facilities",
  "Workshops & Industrial Operations",
];

/* ------------------------------ Helpers ----------------------------- */

// eslint-disable-next-line @next/next/no-img-element
const Img = (props: React.ImgHTMLAttributes<HTMLImageElement>) => <img loading="lazy" alt="" {...props} />;

function SectionHeader({
  eyebrow,
  title,
  action,
}: {
  eyebrow: string;
  title: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:mb-12 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-3">
        <p className="eyebrow">{eyebrow}</p>
        <h2 className="heading-1">{title}</h2>
      </div>
      {action}
    </div>
  );
}

function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="card flex flex-col items-start gap-3 p-6">
      <p className="text-body">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="btn-outline btn-sm">
          Try again
        </button>
      )}
    </div>
  );
}

/* ------------------------------- Hero ------------------------------- */

function Hero() {
  return (
    <section className="section-dark relative overflow-hidden">
      {/* Background image (public/hero.png) with a dark-green overlay for text contrast */}
      <Image src="/hero.png" alt="" fill priority sizes="100vw" className="object-cover object-center" />
      <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-secondary/95 via-secondary/80 to-secondary/40" />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-32 -top-32 size-[28rem] rounded-full bg-tertiary/10 blur-3xl"
      />
      <div className="container-page relative py-16 sm:py-24 lg:py-32">
        <div className="max-w-3xl space-y-6 sm:space-y-8">
          <p className="eyebrow">Energy • Machinery • Industrial Supplies</p>
          <h1 className="heading-display">
            Keep your business <span className="text-highlight">moving.</span>
          </h1>
          <p className="text-lead max-w-2xl">
            Fuzio Gorilla provides the products, equipment and practical solutions businesses need to
            operate, build and grow.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href="/products" className="btn-primary">
              Shop Products
            </Link>
            <a href={WHATSAPP.requestQuote} target="_blank" rel="noopener noreferrer" className="btn-outline-light">
              Request a Quote
            </a>
          </div>
        </div>

        <ul className="mt-12 flex flex-wrap gap-x-8 gap-y-3 border-t border-primary/15 pt-6 sm:mt-16">
          {HERO_POINTS.map((p) => (
            <li key={p} className="flex items-center gap-2 text-sm font-medium text-primary/80 sm:text-base">
              <span className="size-1.5 rounded-full bg-tertiary" />
              {p}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ----------------------------- Categories --------------------------- */

function CategoryTile({ category }: { category: Category }) {
  const src = mediaUrl(category.image);
  return (
    <Link href="/products" className="card card-hover group overflow-hidden">
      <div className="aspect-[4/3] overflow-hidden bg-secondary-soft">
        {src ? (
          <Img src={src} alt={category.name} className="size-full object-cover transition duration-300 group-hover:scale-105" />
        ) : (
          <div className="flex size-full items-center justify-center font-heading text-4xl font-bold text-secondary/30">
            {category.name.charAt(0)}
          </div>
        )}
      </div>
      <div className="flex items-center justify-between gap-2 p-4">
        <h3 className="heading-3 truncate">{category.name}</h3>
        <span aria-hidden className="text-tertiary-dark transition group-hover:translate-x-1">→</span>
      </div>
    </Link>
  );
}

function Categories() {
  const { categories, loading, error, refetch } = useCategories();

  return (
    <section className="section section-muted">
      <div className="container-page">
        <SectionHeader eyebrow="Shop by category" title="Find what your business needs." />

        {error ? (
          <ErrorBox message={error} onRetry={refetch} />
        ) : loading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 lg:gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="skeleton aspect-[4/3.6]" />
            ))}
          </div>
        ) : categories.length === 0 ? (
          <p className="text-body">Categories will appear here soon.</p>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 lg:gap-6">
            {categories.map((c) => (
              <CategoryTile key={c.id} category={c} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/* ------------------------- Featured products ------------------------ */

function ProductTile({ product }: { product: ProductCard }) {
  return (
    <article className="card card-hover flex flex-col overflow-hidden">
      <div className="aspect-square overflow-hidden bg-secondary-soft">
        {product.image_url ? (
          <Img src={product.image_url} alt={product.name} className="size-full object-cover" />
        ) : (
          <div className="flex size-full items-center justify-center font-heading text-5xl font-bold text-secondary/25">
            {product.name.charAt(0)}
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4 sm:p-5">
        <div className="space-y-1">
          <h3 className="heading-3 line-clamp-1">{product.name}</h3>
          <p className="text-small line-clamp-2">{product.description}</p>
        </div>
        <p className="mt-auto font-semibold">
          {product.min_price !== null ? (
            <>
              <span className="text-small font-normal">From </span>
              {formatKES(product.min_price)}
            </>
          ) : (
            <span className="text-small">Price on request</span>
          )}
        </p>
        <div className="flex gap-2">
          <Link href="/products" className="btn-secondary btn-sm flex-1">
            View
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

function FeaturedProducts() {
  const { products, loading, error, refetch } = useFeaturedProducts();

  return (
    <section className="section">
      <div className="container-page">
        <SectionHeader
          eyebrow="Featured"
          title="Popular products, ready when you are."
          action={
            <Link href="/products" className="link-arrow">
              View all products →
            </Link>
          }
        />

        {error ? (
          <ErrorBox message={error} onRetry={refetch} />
        ) : loading ? (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="skeleton aspect-[3/4]" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <p className="text-body">Featured products will appear here soon.</p>
        ) : (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
            {products.map((p) => (
              <ProductTile key={p.id} product={p} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/* ------------------------ From product to solution ------------------ */

function Solution() {
  return (
    <section className="section section-dark">
      <div className="container-page grid gap-10 lg:grid-cols-2 lg:items-center lg:gap-16">
        <div className="space-y-6">
          <p className="eyebrow">From product to solution</p>
          <h2 className="heading-display">
            Supply. <span className="text-highlight">Install.</span> Support.
          </h2>
          <p className="text-lead max-w-xl">
            Sometimes you need a product. Sometimes you need equipment installed and running. We support
            you from selection through implementation.
          </p>
          <a href={WHATSAPP.talkToTeam} target="_blank" rel="noopener noreferrer" className="btn-primary">
            Talk to Our Team
          </a>
        </div>

        <ol className="space-y-4">
          {STEPS.map((s) => (
            <li key={s.n} className="flex gap-4 rounded-2xl border border-primary/15 bg-primary/5 p-5 sm:gap-6 sm:p-6">
              <span className="font-heading text-3xl font-bold text-tertiary sm:text-4xl">{s.n}</span>
              <div className="space-y-1">
                <h3 className="heading-3">{s.title}</h3>
                <p className="text-body">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function WhyUs() {
  return (
    <section className="section">
      <div className="container-page">
        <SectionHeader eyebrow="Why Fuzio Gorilla" title="Solutions that keep work moving." />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {WHY.map((w, i) => (
            <div key={w.title} className="card space-y-3 p-6">
              <span className="icon-box font-heading font-bold">{i + 1}</span>
              <h3 className="heading-3">{w.title}</h3>
              <p className="text-body">{w.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Industries() {
  return (
    <section className="section section-muted">
      <div className="container-page">
        <SectionHeader eyebrow="Industries" title="Built for the way Kenyan businesses work." />
        <ul className="flex flex-wrap gap-2 sm:gap-3">
          {INDUSTRIES.map((i) => (
            <li key={i} className="chip">
              {i}
            </li>
          ))}
        </ul>
        <div className="mt-8 sm:mt-10">
          <a href={WHATSAPP.talkToTeam} target="_blank" rel="noopener noreferrer" className="btn-secondary">
            Talk to Our Team
          </a>
        </div>
      </div>
    </section>
  );
}

function FinalCta() {
  return (
    <section className="section">
      <div className="container-page">
        <div className="rounded-3xl bg-tertiary p-8 text-secondary sm:p-12 lg:p-16">
          <div className="max-w-2xl space-y-4">
            <p className="eyebrow !text-secondary/70">Have a project?</p>
            <h2 className="heading-1">Start with the requirement.</h2>
            <p className="text-lead !text-secondary/80">
              Tell us what you need, the quantity or specification, and where it&apos;s going. We&apos;ll help
              find the right products and support the installation.
            </p>
            <div className="flex flex-col gap-3 pt-2 sm:flex-row">
              <a href={WHATSAPP.requestQuote} target="_blank" rel="noopener noreferrer" className="btn-secondary">
                Request a Quote
              </a>
              <a href={WHATSAPP.enquire} target="_blank" rel="noopener noreferrer" className="btn-outline !border-secondary/40">
                WhatsApp Us
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------- Page ------------------------------- */

export default function Home() {
  return (
    <>
      <Hero />
      <Categories />
      <FeaturedProducts />
      <Solution />
      <WhyUs />
      <Industries />
      <FinalCta />
    </>
  );
}