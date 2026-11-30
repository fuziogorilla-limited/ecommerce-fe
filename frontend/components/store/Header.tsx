"use client";

// components/store/Header.tsx
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";
import { useCart, useContactInfo } from "@/hooks/useGuest";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/products", label: "Products" },
  { href: "/assessment", label: "Assessment" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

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

export default function Header() {
  return (
    <Suspense
      fallback={
        <header className="sticky top-0 z-50 border-b border-line bg-primary/90 backdrop-blur">
          <div className="container-page flex h-16 items-center justify-between sm:h-20">
            <Link href="/" className="font-heading text-lg font-bold">
              Fuzio <span className="text-secondary/70">Gorilla</span>
            </Link>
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

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const quote = wa(
    "Hello Fuzio Gorilla, I would like to request a quote."
  );

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-primary/90 backdrop-blur">
      <div className="container-page flex h-16 items-center justify-between gap-4 sm:h-20">
        {/* Logo */}
        <Link
          href="/"
          className="flex items-center gap-2"
          onClick={() => setOpen(false)}
        >
          <span className="flex size-9 items-center justify-center rounded-lg bg-secondary font-heading text-lg font-bold text-tertiary">
            F
          </span>
          <span className="font-heading text-lg font-bold leading-none sm:text-xl">
            Fuzio <span className="text-secondary/70">Gorilla</span>
          </span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                isActive(n.href)
                  ? "bg-secondary text-primary"
                  : "text-secondary hover:bg-secondary-soft"
              }`}
            >
              {n.label}
            </Link>
          ))}
        </nav>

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

          <a
            href={quote}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary btn-sm hidden md:inline-flex"
          >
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
              {open ? (
                <path d="M6 6l12 12M18 6L6 18" />
              ) : (
                <path d="M4 7h16M4 12h16M4 17h16" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {open && (
        <nav
          className="border-t border-line bg-primary md:hidden"
          aria-label="Mobile"
        >
          <div className="container-page flex flex-col gap-1 py-4">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                onClick={() => setOpen(false)}
                className={`rounded-xl px-4 py-3 text-base font-medium ${
                  isActive(n.href)
                    ? "bg-secondary text-primary"
                    : "hover:bg-secondary-soft"
                }`}
              >
                {n.label}
              </Link>
            ))}

            <a
              href={quote}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary mt-2"
            >
              Request a Quote
            </a>
          </div>
        </nav>
      )}
    </header>
  );
}