"use client";

// components/store/Footer.tsx
import Link from "next/link";
import { useContactInfo } from "@/hooks/useGuest";
import { SITE } from "@/lib/site";

const SHOP = [
  { href: "/products", label: "Products" },
  { href: "/cart", label: "Cart" },
  { href: "/checkout", label: "Checkout" },
];
const COMPANY = [
  { href: "/about", label: "About us" },
  { href: "/contact", label: "Contact" },
];

export default function Footer() {
  // Phone, WhatsApp and email come from the business info saved in the admin dashboard.
  const { phone, phoneHref, email, emailHref, wa, hasWhatsApp } = useContactInfo();

  return (
    <footer className="section-dark">
      <div className="container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4 lg:py-20">
        <div className="space-y-4 sm:col-span-2 lg:col-span-1">
          <p className="font-heading text-2xl font-bold">
            Fuzio <span className="text-tertiary">Gorilla</span>
          </p>
          <p className="text-body max-w-xs">{SITE.description}</p>
          <p className="font-heading text-lg font-semibold text-tertiary">{SITE.tagline}</p>
        </div>

        <FooterCol title="Shop" links={SHOP} />
        <FooterCol title="Company" links={COMPANY} />

        <div className="space-y-4">
          <h3 className="eyebrow">Contact</h3>
          <ul className="space-y-2 text-sm text-primary/80 sm:text-base">
            {hasWhatsApp && (
              <li>
                <a
                  href={wa("Hello Fuzio Gorilla, I would like to enquire about your products and services.")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-tertiary"
                >
                  WhatsApp
                </a>
              </li>
            )}
            {phone && (
              <li>
                <a href={phoneHref} className="hover:text-tertiary">{phone}</a>
              </li>
            )}
            {email && (
              <li>
                <a href={emailHref} className="break-all hover:text-tertiary">{email}</a>
              </li>
            )}
            <li>{SITE.location}</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-primary/15">
        <div className="container-page flex flex-col gap-2 py-5 text-xs text-primary/60 sm:flex-row sm:items-center sm:justify-between sm:text-sm">
          <p>© {SITE.legalName}. All rights reserved.</p>
          <p>{SITE.location}</p>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div className="space-y-4">
      <h3 className="eyebrow">{title}</h3>
      <ul className="space-y-2 text-sm text-primary/80 sm:text-base">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="hover:text-tertiary">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}