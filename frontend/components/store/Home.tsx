"use client";

// components/store/Home.tsx
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useCategories, useContactInfo, useProducts } from "@/hooks/useGuest";
import { formatMoney, mediaUrl } from "@/lib/site";
import type { GuestCategory, GuestProduct } from "@/types/guest";

type Contact = ReturnType<typeof useContactInfo>;

/* ------------------------------ Content ----------------------------- */

const CAPABILITIES = [
  { icon: "supply", title: "Supply", text: "Equipment, materials and consumables from established suppliers." },
  { icon: "install", title: "Installation", text: "Setup for applicable equipment and systems." },
  { icon: "support", title: "Project support", text: "Product selection, technical help and coordination." },
  { icon: "delivery", title: "Delivery across Kenya", text: "From a single item to a full project." },
] as const;

const PROCESS = [
  { title: "Tell us what you need", text: "Share the product, quantity or specification, and where it's going." },
  { title: "We confirm the right fit", text: "We check suitability and specifications, then send you a quote." },
  { title: "Delivered and installed", text: "Delivery across Kenya, with installation for applicable equipment." },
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

function Icon({ name }: { name: (typeof CAPABILITIES)[number]["icon"] }) {
  const paths: Record<string, React.ReactNode> = {
    supply: (
      <>
        <path d="M21 8 12 3 3 8v8l9 5 9-5z" />
        <path d="m3 8 9 5 9-5" />
        <path d="M12 13v8" />
      </>
    ),
    install: (
      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
    ),
    support: (
      <>
        <rect x="8" y="2" width="8" height="4" rx="1" />
        <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
        <path d="m9 14 2 2 4-4" />
      </>
    ),
    delivery: (
      <>
        <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2" />
        <path d="M15 18H9" />
        <path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14" />
        <circle cx="17" cy="18" r="2" />
        <circle cx="7" cy="18" r="2" />
      </>
    ),
  };
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className="size-5"
    >
      {paths[name]}
    </svg>
  );
}

function SectionHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:mb-10 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-xl space-y-2">
        <h2 className="heading-1">{title}</h2>
        {description && <p className="text-body">{description}</p>}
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

/** The memorable moment: describe the requirement, send it on WhatsApp with the message ready. */
function QuoteCard({ categories, contact }: { categories: GuestCategory[]; contact: Contact }) {
  const [need, setNeed] = useState("");
  const picks = categories.slice(0, 5);

  function addPick(name: string) {
    setNeed((n) => {
      if (n.toLowerCase().includes(name.toLowerCase())) return n;
      return n.trim() ? `${n.trim()}, ${name}` : name;
    });
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const text = need.trim();
    const message = text
      ? `Hello Fuzio Gorilla, I'd like a quote for: ${text}`
      : "Hello Fuzio Gorilla, I'd like a quote.";
    // WhatsApp number from the business info. Until one is saved this opens /contact instead.
    window.open(contact.wa(message), "_blank", "noopener,noreferrer");
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl bg-primary p-5 text-secondary shadow-(--shadow-card) sm:p-6">
      <div className="space-y-1">
        <h2 className="heading-2">Get a quote today</h2>
        <p className="text-small">Tell us the product, quantity and delivery location.</p>
      </div>

      <div>
        <label htmlFor="quote-need" className="label">
          What do you need?
        </label>
        <textarea
          id="quote-need"
          rows={3}
          className="input resize-none"
          placeholder="e.g. 10 kW solar system for a warehouse in Ruiru"
          value={need}
          onChange={(e) => setNeed(e.target.value)}
        />
      </div>

      {picks.length > 0 && (
        <div className="space-y-2">
          <p className="text-small">Or start from a category</p>
          <div className="flex flex-wrap gap-2">
            {picks.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => addPick(c.name)}
                className="chip cursor-pointer transition-colors hover:border-secondary hover:bg-secondary-soft"
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <button type="submit" className="btn-primary w-full">
        {contact.hasWhatsApp || contact.loading ? "Send on WhatsApp" : "Send an enquiry"}
      </button>
      <p className="text-small text-center">
        {contact.hasWhatsApp || contact.loading
          ? "Opens WhatsApp with your message ready to send."
          : "Opens our contact page."}
      </p>
    </form>
  );
}

function Hero({ categories, contact }: { categories: GuestCategory[]; contact: Contact }) {
  return (
    <section className="section-dark relative overflow-hidden">
      <Image src="/hero.png" alt="" fill priority sizes="100vw" className="object-cover object-center" />
      <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-secondary/95 via-secondary/85 to-secondary/60" />

      <div className="container-page relative grid gap-10 py-14 sm:py-20 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-center lg:gap-16 lg:py-24">
        <div className="space-y-6">
          <h1 className="font-heading text-4xl font-normal leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
            Keep your business moving.
          </h1>
          <p className="text-lead max-w-xl">
            Energy, machinery and industrial supplies, with the technical help to choose the right equipment and
            get it installed.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href="/products" className="btn-primary">
              Shop products
            </Link>
            {/* The phone number comes from the business info saved in the admin dashboard. */}
            {contact.phone ? (
              <a href={contact.phoneHref} className="btn-outline-light">
                Call {contact.phone}
              </a>
            ) : contact.loading ? (
              <span aria-hidden className="skeleton h-11 w-44 rounded-full" />
            ) : (
              <Link href="/contact" className="btn-outline-light">
                Contact us
              </Link>
            )}
          </div>
        </div>

        <QuoteCard categories={categories} contact={contact} />
      </div>
    </section>
  );
}

/* --------------------------- Capabilities --------------------------- */

function Capabilities() {
  return (
    <section aria-label="What we do" className="border-b border-line">
      <ul className="container-page grid gap-6 py-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
        {CAPABILITIES.map((c) => (
          <li key={c.title} className="flex gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary-soft text-secondary">
              <Icon name={c.icon} />
            </span>
            <div className="space-y-1">
              <h3 className="heading-3">{c.title}</h3>
              <p className="text-body">{c.text}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ----------------------------- Categories --------------------------- */

function CategoryTile({ category }: { category: GuestCategory }) {
  const src = mediaUrl(category.image);
  return (
    <Link
      href={`/categories/${category.id}`}
      className="group relative block aspect-[4/5] overflow-hidden rounded-xl bg-secondary"
    >
      {src ? (
        <Img
          src={src}
          alt=""
          className="absolute inset-0 size-full object-cover transition duration-500 group-hover:scale-105"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center font-heading text-8xl font-bold text-primary/10">
          {category.name.charAt(0)}
        </div>
      )}
      <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-secondary/90 via-secondary/20 to-transparent" />
      <h3 className="heading-3 absolute inset-x-0 bottom-0 p-4 text-primary group-hover:underline sm:p-5">
        {category.name}
      </h3>
    </Link>
  );
}

function Categories({
  categories,
  loading,
  error,
  refetch,
}: {
  categories: GuestCategory[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
}) {
  return (
    <section className="section section-muted">
      <div className="container-page">
        <SectionHeader title="Shop by category" description="Browse what we supply, then ask us about the specifics." />

        {error ? (
          <ErrorBox message={error} onRetry={refetch} />
        ) : loading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-5">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="skeleton aspect-[4/5]" />
            ))}
          </div>
        ) : categories.length === 0 ? (
          <p className="text-body">Categories will appear here soon.</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-5">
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

function ProductTile({ product, contact }: { product: GuestProduct; contact: Contact }) {
  const href = `/products/${product.id}`;
  const image = mediaUrl(product.image);
  return (
    <article className="group relative flex flex-col">
      <div className="aspect-[4/3] overflow-hidden rounded-xl bg-secondary-soft">
        {image ? (
          <Img
            src={image}
            alt=""
            className="size-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex size-full items-center justify-center font-heading text-5xl font-bold text-secondary/25">
            {product.name.charAt(0)}
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-1 flex-col gap-1">
        <h3 className="heading-3 line-clamp-1">
          {/* stretched link: the whole card is clickable */}
          <Link href={href} className="after:absolute after:inset-0 hover:underline">
            {product.name}
          </Link>
        </h3>
        <p className="text-small line-clamp-2">{product.description}</p>

        <div className="mt-auto flex items-center justify-between gap-3 pt-3">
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
          <a
            href={contact.wa(`Hello Fuzio Gorilla, I'm interested in ${product.name}.`)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-outline btn-sm relative z-10 shrink-0"
          >
            Enquire
          </a>
        </div>
      </div>
    </article>
  );
}

function FeaturedProducts({ contact }: { contact: Contact }) {
  const { items, loading, error, refetch } = useProducts({ feature: true });
  const products = items.slice(0, 4);

  return (
    <section className="section">
      <div className="container-page">
        <SectionHeader
          title="Popular products"
          description="Ready to quote and deliver."
          action={
            <Link href="/products" className="link-arrow">
              View all products
            </Link>
          }
        />

        {error && products.length === 0 ? (
          <ErrorBox message={error.message} onRetry={refetch} />
        ) : loading && products.length === 0 ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4 lg:gap-x-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="space-y-3">
                <div className="skeleton aspect-[4/3]" />
                <div className="skeleton h-4 w-2/3" />
                <div className="skeleton h-4 w-1/3" />
              </div>
            ))}
          </div>
        ) : products.length === 0 ? (
          <p className="text-body">Featured products will appear here soon.</p>
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4 lg:gap-x-6">
            {products.map((p) => (
              <ProductTile key={p.id} product={p} contact={contact} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/* ------------------------------ Process ----------------------------- */

function Process({ contact }: { contact: Contact }) {
  return (
    <section className="section section-dark">
      <div className="container-page grid gap-10 lg:grid-cols-2 lg:items-center lg:gap-20">
        <div className="space-y-6">
          <h2 className="heading-display">From product to solution</h2>
          <p className="text-lead max-w-md">
            Sometimes you need a product. Sometimes you need equipment installed and running. We support you from
            selection through implementation.
          </p>
          <a
            href={contact.wa("Hello Fuzio Gorilla, I'd like to talk to your team about a project.")}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary"
          >
            Talk to our team
          </a>
        </div>

        {/* A real sequence, so the numbers stay */}
        <ol className="space-y-8">
          {PROCESS.map((s, i) => (
            <li
              key={s.title}
              className="relative pl-14 before:absolute before:left-[17px] before:top-11 before:-bottom-8 before:w-px before:bg-primary/20 last:before:hidden"
            >
              <span className="absolute left-0 top-0 flex size-9 items-center justify-center rounded-full bg-tertiary font-heading text-sm font-bold text-secondary">
                {i + 1}
              </span>
              <h3 className="heading-3">{s.title}</h3>
              <p className="text-body mt-1">{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* -------------------------------- Why ------------------------------- */

function WhyUs() {
  return (
    <section className="section">
      <div className="container-page grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-20">
        <div className="space-y-3 lg:sticky lg:top-24 lg:self-start">
          <h2 className="heading-1">Why Fuzio Gorilla</h2>
          <p className="text-body max-w-sm">Solutions that keep work moving, from a single item to a full project.</p>
        </div>

        <dl className="divide-y divide-line border-y border-line">
          {WHY.map((w) => (
            <div key={w.title} className="grid gap-1 py-5 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-6">
              <dt className="heading-3">{w.title}</dt>
              <dd className="text-body">{w.text}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/* ----------------------------- Industries --------------------------- */

function Industries({ contact }: { contact: Contact }) {
  return (
    <section className="section section-muted">
      <div className="container-page">
        <SectionHeader
          title="Built for the way Kenyan businesses work"
          description="Choose your industry to start a WhatsApp enquiry."
        />

        <ul className="grid gap-px overflow-hidden rounded-xl border border-line bg-line md:grid-cols-3">
          {INDUSTRIES.map((name) => (
            <li key={name} className="bg-primary">
              <a
                href={contact.wa(`Hello Fuzio Gorilla, I'm looking for products for ${name}.`)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-full items-center justify-between gap-3 px-5 py-4 text-[13px] font-medium transition-colors hover:bg-secondary-soft"
              >
                {name}
                <span className="text-small shrink-0">Enquire</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ------------------------------ Final CTA --------------------------- */

function FinalCta({ contact }: { contact: Contact }) {
  const hasDetails = contact.phone || contact.email || contact.hours.length > 0;

  return (
    <section className="section">
      <div className="container-page">
        <div className="grid gap-8 rounded-3xl bg-tertiary p-8 text-secondary sm:p-12 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:gap-16 lg:p-16">
          <div className="space-y-4">
            <h2 className="heading-1">Have a project? Start with the requirement.</h2>
            <p className="text-lead !text-secondary/80 max-w-lg">
              Tell us what you need, the quantity or specification, and where it&apos;s going. We&apos;ll help find
              the right products and support the installation.
            </p>
            <div className="flex flex-col gap-3 pt-2 sm:flex-row">
              <a
                href={contact.wa("Hello Fuzio Gorilla, I'd like a quote.")}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary"
              >
                Request a quote
              </a>
              {contact.phone && (
                <a href={contact.phoneHref} className="btn-outline !border-secondary/40">
                  Call us
                </a>
              )}
            </div>
          </div>

          {hasDetails && (
            <dl className="space-y-5 text-[13px] lg:border-l lg:border-secondary/20 lg:pl-10">
              {contact.phone && (
                <div>
                  <dt className="font-medium">Phone</dt>
                  <dd>
                    <a href={contact.phoneHref} className="hover:underline">
                      {contact.phone}
                    </a>
                  </dd>
                </div>
              )}
              {contact.email && (
                <div>
                  <dt className="font-medium">Email</dt>
                  <dd>
                    <a href={contact.emailHref} className="break-all hover:underline">
                      {contact.email}
                    </a>
                  </dd>
                </div>
              )}
              {contact.hours.length > 0 && (
                <div>
                  <dt className="font-medium">Opening hours</dt>
                  {contact.hours.map((h) => (
                    <dd key={h.label} className="flex justify-between gap-4">
                      <span>{h.label}</span>
                      <span>{h.value}</span>
                    </dd>
                  ))}
                </div>
              )}
            </dl>
          )}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------- Page ------------------------------- */

export default function Home() {
  // Business info is one shared request (also used by Header and Footer).
  const contact = useContactInfo();
  const categories = useCategories();

  return (
    <>
      <Hero categories={categories.data ?? []} contact={contact} />
      <Capabilities />
      <Categories
        categories={categories.data ?? []}
        loading={categories.loading}
        error={categories.error?.message ?? null}
        refetch={categories.refetch}
      />
      <FeaturedProducts contact={contact} />
      <Process contact={contact} />
      <WhyUs />
      <Industries contact={contact} />
      <FinalCta contact={contact} />
    </>
  );
}