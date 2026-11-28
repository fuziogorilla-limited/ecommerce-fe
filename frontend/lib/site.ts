/**
 * lib/site.ts
 * Small helpers and constants shared by the storefront and the admin dashboard.
 * Display only: money arrives from the backend as a string and the UI never calculates with it.
 */

// ---------------------------------------------------------------------------
// Brand
// ---------------------------------------------------------------------------
export const SITE = {
  name: "Fuzio Gorilla",
  initials: "FG",
  tagline: "Tougher than the job.",
} as const;

// ---------------------------------------------------------------------------
// Money
// ---------------------------------------------------------------------------
const kes = new Intl.NumberFormat("en-KE", {
  style: "currency",
  currency: "KES",
  minimumFractionDigits: 0, // "Ksh 3,400" for whole amounts, "Ksh 3,400.50" otherwise
  maximumFractionDigits: 2,
});

/** Formats a number for display. Pass `Number(decimalString)`; never use the result in calculations. */
export function formatKES(value: number): string {
  return Number.isFinite(value) ? kes.format(value) : "—";
}

/** Same, straight from a backend DecimalString such as "34500.00". Returns the input unchanged if it isn't numeric. */
export function formatMoney(value: string | null | undefined): string {
  if (value == null || value === "") return "—";
  const n = Number(value);
  return Number.isNaN(n) ? value : formatKES(n);
}

// ---------------------------------------------------------------------------
// Media
// ---------------------------------------------------------------------------
/**
 * Where uploaded files are served from. Defaults to the API's origin
 * (NEXT_PUBLIC_API_BASE_URL minus its path). Set NEXT_PUBLIC_MEDIA_URL if images live on a
 * CDN or another host, e.g. https://cdn.example.com
 */
function resolveMediaOrigin(): string {
  const explicit = process.env.NEXT_PUBLIC_MEDIA_URL;
  const source = explicit || process.env.NEXT_PUBLIC_API_BASE_URL;
  if (!source) return "";
  try {
    return new URL(source).origin;
  } catch {
    return "";
  }
}

const MEDIA_ORIGIN = resolveMediaOrigin();

/**
 * Turns an image value from the API into something usable in <img src>.
 * The backend returns absolute URLs when it has the request, and relative paths ("/media/x.png")
 * otherwise; both work. Returns null for empty values so callers can show a placeholder.
 */
export function mediaUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (/^(https?:)?\/\//.test(url) || url.startsWith("data:") || url.startsWith("blob:")) return url;
  return `${MEDIA_ORIGIN}${url.startsWith("/") ? "" : "/"}${url}`;
}