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
  /** Shown in the footer and the contact form. Set it to the registered company name. */
  legalName: "Fuzio Gorilla",
  initials: "FG",
  tagline: "Tougher than the job.",
  description: "Energy, machinery and industrial supplies, delivered across Kenya.",
  location: "Nairobi, Kenya",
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

// ---------------------------------------------------------------------------
// Opening hours
// ---------------------------------------------------------------------------
const WEEK = [
  ["monday", "Mon"],
  ["tuesday", "Tue"],
  ["wednesday", "Wed"],
  ["thursday", "Thu"],
  ["friday", "Fri"],
  ["saturday", "Sat"],
  ["sunday", "Sun"],
] as const;

/** "08:00" -> "8:00 AM" */
function clock(t: unknown): string {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(t ?? ""));
  if (!m) return String(t ?? "");
  const h = Number(m[1]);
  return `${h % 12 || 12}:${m[2]} ${h >= 12 ? "PM" : "AM"}`;
}

/**
 * Turns the Info.working_hrs JSON saved by the dashboard into display rows, merging neighbouring
 * days that share the same hours: [{ label: "Mon – Fri", value: "8:00 AM – 5:00 PM" }, { label: "Sun", value: "Closed" }].
 * Older free-form data such as { "Mon - Fri": "8am - 5pm" } is shown as it was saved.
 */
export function formatHours(raw: unknown): { label: string; value: string }[] {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return [];
  const obj = raw as Record<string, unknown>;

  const days = WEEK.map(([key, short]) => {
    const d = obj[key] as { open?: string; close?: string; closed?: boolean } | null | undefined;
    if (!d || typeof d !== "object") return null;
    return { short, value: d.closed ? "Closed" : `${clock(d.open)} – ${clock(d.close)}` };
  });

  if (days.every((d) => d === null)) {
    return Object.entries(obj)
      .filter(([, v]) => typeof v === "string" || typeof v === "number")
      .map(([label, v]) => ({ label, value: String(v) }));
  }

  const out: { label: string; value: string }[] = [];
  let i = 0;
  while (i < days.length) {
    const cur = days[i];
    if (!cur) {
      i++;
      continue;
    }
    let j = i;
    while (j + 1 < days.length && days[j + 1]?.value === cur.value) j++;
    out.push({ label: j > i ? `${cur.short} – ${days[j]!.short}` : cur.short, value: cur.value });
    i = j + 1;
  }
  return out;
}