/**
 * lib/routes.ts
 * Every backend endpoint path in one place. Paths are relative to NEXT_PUBLIC_API_BASE_URL,
 * start with "/" and end with "/" (Django requires the trailing slash).
 *
 * The prefixes must match how your backend root urls.py includes each app, e.g.
 *   path("guest/",     include("guest.urls")),
 *   path("inventory/", include("inventory.urls")),
 *   path("auth/",      include("authentication.urls")),
 *   path("payments/",  include("payments.urls")),
 * If your URLs live under "/api/...", put "/api" in NEXT_PUBLIC_API_BASE_URL, not here.
 */

export const API_PREFIX = {
  auth: "auth",
  guest: "guest",
  admin: "inventory",
  payments: "payments",
} as const;

const build = (prefix: string, ...parts: string[]) =>
  `/${[prefix, ...parts].filter(Boolean).join("/")}/`;

/** `list()` -> /prefix/name/   `detail(id)` -> /prefix/name/<id>/ */
const resource = (prefix: string, name: string) => ({
  list: () => build(prefix, name),
  detail: (id: string) => build(prefix, name, id),
});

// ---------------------------------------------------------------------------
// Auth (admin login)
// TODO: confirm both paths against authentication/urls.py
// ---------------------------------------------------------------------------
export const authRoutes = {
  login: () => build(API_PREFIX.auth, "login"),
  /** SimpleJWT TokenRefreshView: POST { refresh } -> { access } */
  refresh: () => build(API_PREFIX.auth, "token", "refresh"),
  passwordOtp: () => build(API_PREFIX.auth, "password", "otp"),
  passwordVerify: () => build(API_PREFIX.auth, "password", "verify"),
  passwordReset: () => build(API_PREFIX.auth, "password", "reset"),
} as const;

// ---------------------------------------------------------------------------
// Guest (storefront): no login, session cookie
// ---------------------------------------------------------------------------
const g = API_PREFIX.guest;

export const guestRoutes = {
  // Catalog (GET only)
  categories: () => build(g, "categories"),
  brands: () => build(g, "brands"),
  cities: () => build(g, "city"),
  info: () => build(g, "info"),
  inquiryTypes: () => build(g, "inquiry-types"),
  products: () => build(g, "products"),
  product: (id: string) => build(g, "products", id),
  productVariants: () => build(g, "product-variants"),

  // Cart
  cart: () => build(g, "cart"),
  cartLine: (id: string) => build(g, "cart", id),

  // Orders
  orders: () => build(g, "order"),
  order: (id: string) => build(g, "order", id),

  // Inquiries (POST only)
  inquiry: () => build(g, "inquiry"),
} as const;

// ---------------------------------------------------------------------------
// Payments (M-Pesa): guest session cookie, same as cart / orders.
// payments/callback/ is called by Safaricom only, so it is deliberately not listed.
// ---------------------------------------------------------------------------
const p = API_PREFIX.payments;

export const paymentRoutes = {
  /** POST { order_id } -> 202 STK Push sent, 409 an attempt is already pending */
  initiate: () => build(p, "initiate"),
  /** GET -> Payment */
  status: (id: string) => build(p, "status", id),
} as const;

// ---------------------------------------------------------------------------
// Admin (inventory): JWT, staff only
// ---------------------------------------------------------------------------
const a = API_PREFIX.admin;

export const adminRoutes = {
  category: resource(a, "category"),
  brand: resource(a, "brand"),
  color: resource(a, "color"),
  size: resource(a, "size"),
  productImage: resource(a, "product-image"),
  product: resource(a, "product"),
  productVariant: resource(a, "product-variant"),
  city: resource(a, "city"),
  inquiryType: resource(a, "inquiry-type"),
  inquiry: resource(a, "inquiry"),
  info: resource(a, "info"),
  supplier: resource(API_PREFIX.auth, "supplier"),
  order: resource(a, "order"),
  overview: () => build(a, "overview"),
} as const;

export type ResourceRoutes = ReturnType<typeof resource>;