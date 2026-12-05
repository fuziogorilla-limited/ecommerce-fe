/**
 * lib/metadata.ts
 * One place for the store's name, URL and SEO copy, so every page's metadata stays consistent.
 *
 *   export const metadata = pageMetadata({ title: "About us", description: "...", path: "/about" });
 */
import type { Metadata } from "next";

export const SITE_NAME = "Fuzio Gorilla";
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://fuziogorilla.co.ke").replace(/\/+$/, "");
export const SITE_TAGLINE = "Energy, Machinery & Industrial Supplies in Kenya";
export const SITE_DESCRIPTION =
  "Energy, machinery and industrial supplies for businesses across Kenya. Solar PV, equipment, PPE and workplace essentials, with delivery, installation and support.";

/** Social preview image. Must be PNG/JPG (WhatsApp, Facebook and X don't show SVG). Ideally 1200×630. */
export const OG_IMAGE = { url: "/og-image.png", width: 1200, height: 630, alt: `${SITE_NAME}: ${SITE_TAGLINE}` };

interface PageMetaInput {
  /** Short page title; the layout adds " | Fuzio Gorilla". */
  title: string;
  description?: string;
  /** Path of the page, e.g. "/about". Used for the canonical URL and og:url. */
  path: string;
  /** true for cart, checkout, orders, admin: pages search engines shouldn't list. */
  noIndex?: boolean;
}

/**
 * Child pages must repeat openGraph / twitter in full (Next replaces those objects instead of
 * merging them), so this builds them every time.
 */
export function pageMetadata({ title, description = SITE_DESCRIPTION, path, noIndex = false }: PageMetaInput): Metadata {
  const fullTitle = `${title} | ${SITE_NAME}`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      locale: "en_KE",
      siteName: SITE_NAME,
      url: path,
      title: fullTitle,
      description,
      images: [OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [OG_IMAGE.url],
    },
    ...(noIndex && { robots: { index: false, follow: false } }),
  };
}