"use client";

// components/store/Header.tsx
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useDebouncedValue } from "@/hooks/useApi";
import { useCart, useContactInfo, useProducts } from "@/hooks/useGuest";
import { formatMoney, mediaUrl } from "@/lib/site";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/products", label: "Products" },
  { href: "/assessment", label: "Intelligence" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

/** Minimum characters before searching, and how many matches the dropdown shows. */
const MIN_SEARCH = 2;
const MAX_RESULTS = 6;

// eslint-disable-next-line @next/next/no-img-element
const Img = (props: React.ImgHTMLAttributes<HTMLImageElement>) => <img loading="lazy" alt="" {...props} />;

function Logo({ onClick }: { onClick?: () => void }) {
  return (
    <Link href="/" aria-label="Fuzio Gorilla, home" className="flex shrink-0 items-center" onClick={onClick}>
      {/* public/logo.svg. SVGs aren't resized by Next, so skip the optimizer. */}
      <Image src="/logo.svg" alt="Fuzio Gorilla" width={160} height={48} priority unoptimized className="h-9 w-auto sm:h-11" />
    </Link>
  );
}

function CartIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <circle cx="9" cy="20" r="1.5" />
      <circle cx="18" cy="20" r="1.5" />
      <path d="M2 3h3l2.7 12.4a1 1 0 0 0 1 .8h8.8a1 1 0 0 0 1-.8L20 7H6" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

/* ------------------------------ Search ------------------------------ */

/**
 * Live product search. Typing shows up to 6 matches (GET guest/products/?search=);
 * Enter or "See all results" opens /products?search=<text>.
 */
function ProductSearch({ className = "" }: { className?: string }) {
  const router = useRouter();
  const listId = useId();
  const boxRef = useRef<HTMLDivElement>(null);

  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const term = useDebouncedValue(text.trim(), 300);
  const enabled = term.length >= MIN_SEARCH;
  const { items, loading } = useProducts({ search: term, page_size: MAX_RESULTS }, { enabled });
  const results = enabled ? items : [];
  const showList = open && enabled;

  // Close when clicking anywhere outside the search box.
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const close = () => {
    setOpen(false);
    setActive(-1);
  };

  function goToProduct(id: string) {
    close();
    setText("");
    router.push(`/products/${id}`);
  }

  function goToAll() {
    const q = text.trim();
    if (!q) return;
    close();
    router.push(`/products?search=${encodeURIComponent(q)}`);
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (active >= 0 && results[active]) goToProduct(results[active].id);
    else goToAll();
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape") return close();
    if (!showList || results.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(results.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(-1, i - 1));
    }
  }

  return (
    <div ref={boxRef} className={`relative ${className}`}>
      <form role="search" onSubmit={onSubmit}>
        <label htmlFor={`${listId}-input`} className="sr-only">
          Search products
        </label>
        <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-muted">
          <SearchIcon />
        </span>
        <input
          id={`${listId}-input`}
          type="search"
          className="input !rounded-full !py-2 pl-10"
          placeholder="Search products"
          autoComplete="off"
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setActive(-1);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
        />
      </form>

      {showList && (
        <div className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-line bg-primary shadow-(--shadow-card)">
          {results.length === 0 ? (
            <p className="px-4 py-3 text-small">{loading ? "Searching…" : `No products match "${term}".`}</p>
          ) : (
            <>
              <ul id={listId} role="listbox" aria-label="Matching products" className="max-h-80 overflow-y-auto py-1">
                {results.map((p, i) => {
                  const image = mediaUrl(p.image);
                  return (
                    <li
                      key={p.id}
                      id={`${listId}-${i}`}
                      role="option"
                      aria-selected={i === active}
                      onMouseEnter={() => setActive(i)}
                      onMouseDown={(e) => e.preventDefault()} // keep focus so the click lands
                      onClick={() => goToProduct(p.id)}
                      className={`flex cursor-pointer items-center gap-3 px-3 py-2 ${
                        i === active ? "bg-secondary-soft" : ""
                      }`}
                    >
                      <span className="block size-10 shrink-0 overflow-hidden rounded-lg bg-secondary-soft">
                        {image ? (
                          <Img src={image} className="size-full object-cover" />
                        ) : (
                          <span className="flex size-full items-center justify-center font-heading text-sm font-bold text-secondary/30">
                            {p.name.charAt(0)}
                          </span>
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-1 text-sm font-medium">{p.name}</span>
                        <span className="line-clamp-1 text-small">{p.category_name}</span>
                      </span>
                      {p.min_price && (
                        <span className="shrink-0 text-[12px] font-semibold">{formatMoney(p.min_price)}</span>
                      )}
                    </li>
                  );
                })}
              </ul>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={goToAll}
                className="block w-full border-t border-line px-4 py-2.5 text-left text-[12px] font-medium text-secondary hover:bg-secondary-soft"
              >
                See all results for &ldquo;{text.trim()}&rdquo; →
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

/* ------------------------------ Header ------------------------------ */

export default function Header() {
  return (
    <Suspense
      fallback={
        <header className="sticky top-0 z-50 border-b border-line bg-primary/90 backdrop-blur">
          <div className="container-page flex h-16 items-center justify-between sm:h-20">
            <Logo />
          </div>
        </header>
      }
    >
      <HeaderContent />
    </Suspense>
  );
}

function HeaderContent() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // The cart and the business info are shared stores: reading them here costs no extra requests.
  const { itemCount } = useCart();
  const { wa } = useContactInfo();

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  const quote = wa("Hello Fuzio Gorilla, I would like to request a quote.");

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-primary/90 backdrop-blur">
      <div className="container-page flex h-16 items-center justify-between gap-4 sm:h-20">
        <Logo onClick={() => setOpen(false)} />

        {/* Desktop nav */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                isActive(n.href) ? "bg-secondary text-primary" : "text-secondary hover:bg-secondary-soft"
              }`}
            >
              {n.label}
            </Link>
          ))}
        </nav>

        {/* Search, inline on wide screens */}
        <ProductSearch className="hidden w-72 xl:block" />

        {/* Actions */}
        <div className="flex items-center gap-2">
          <Link
            href="/cart"
            aria-label={`Cart${itemCount ? `, ${itemCount} items` : ""}`}
            className="relative flex size-10 items-center justify-center rounded-full text-secondary hover:bg-secondary-soft"
          >
            <CartIcon />
            {itemCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex min-w-5 items-center justify-center rounded-full bg-tertiary px-1 text-[11px] font-bold text-secondary">
                {itemCount}
              </span>
            )}
          </Link>

          <a href={quote} target="_blank" rel="noopener noreferrer" className="btn-primary btn-sm hidden md:inline-flex">
            Request a Quote
          </a>

          <button
            type="button"
            className="flex size-10 items-center justify-center rounded-full hover:bg-secondary-soft md:hidden"
            aria-label="Toggle menu"
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
          >
            <svg
              viewBox="0 0 24 24"
              className="size-6"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden
            >
              {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </div>

      {/* Search, on its own row below xl so it never crowds the nav */}
      <div className="container-page pb-3 xl:hidden">
        <ProductSearch />
      </div>

      {/* Mobile menu */}
      {open && (
        <nav className="border-t border-line bg-primary md:hidden" aria-label="Mobile">
          <div className="container-page flex flex-col gap-1 py-4">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                onClick={() => setOpen(false)}
                className={`rounded-xl px-4 py-3 text-base font-medium ${
                  isActive(n.href) ? "bg-secondary text-primary" : "hover:bg-secondary-soft"
                }`}
              >
                {n.label}
              </Link>
            ))}

            <a href={quote} target="_blank" rel="noopener noreferrer" className="btn-primary mt-2">
              Request a Quote
            </a>
          </div>
        </nav>
      )}
    </header>
  );
}