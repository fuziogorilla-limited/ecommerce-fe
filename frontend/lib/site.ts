// lib/site.ts
// Company constants + small shared helpers.

// Fallbacks. Live values come from the API via useContactInfo().
export const SITE = {
  name: "Fuzio Gorilla",
  legalName: "Fuzio Gorilla Industries Ltd",
  tagline: "Energy • Machinery • Industrial Supplies",
  whatsapp: "254792007273",
  phone: "+254 792 007 273",
  email: "orders@fuziogorilla.co.ke",
  location: "Nairobi, Kenya",
};

/** Build a WhatsApp link with a prefilled message. */
export function whatsappLink(message: string) {
  return `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(message)}`;
}

export const WHATSAPP = {
  talkToTeam: whatsappLink(
    "Hello Fuzio Gorilla, I'd like to talk to your team about my requirement."
  ),
  requestQuote: whatsappLink(
    "Hello Fuzio Gorilla, I would like to request a quote.\n\nProduct / equipment / project needed:\nQuantity or specification:\nDelivery location:"
  ),
  enquire: whatsappLink(
    "Hello Fuzio Gorilla, I would like to enquire about your products and services."
  ),
  product: (name: string) =>
    whatsappLink(
      `Hello Fuzio Gorilla, I'm interested in "${name}". Please share the price, availability and delivery details.`
    ),
};

/** Turn a Django media path (/static/product/x.png) into an absolute URL. */
export function mediaUrl(path?: string | null): string | null {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  const base = process.env.NEXT_PUBLIC_API_URL;
  if (!base) return path;
  try {
    return new URL(path.startsWith("/") ? path : `/${path}`, new URL(base).origin).toString();
  } catch {
    return path;
  }
}

export function formatKES(amount: number) {
  return new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0,
  }).format(amount);
}