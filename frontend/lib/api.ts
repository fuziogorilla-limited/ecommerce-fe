/**
 * lib/api.ts
 * Typed API client for the e-commerce backend.
 *
 *   import { guestApi, adminApi, authApi, ApiError, getErrorMessage } from "@/lib/api";
 *
 * Setup: add to .env.local
 *   NEXT_PUBLIC_API_BASE_URL=http://localhost:8000/api
 *
 * Notes
 *  - Guest cart and orders are tied to a session COOKIE. Call them from the browser (client
 *    components / event handlers). Server components don't carry the visitor's cookie.
 *    Public catalog reads work anywhere (server or client).
 *  - Cross-origin frontends need the backend's CORS_ALLOW_CREDENTIALS + SameSite=None cookie
 *    settings; every request here is sent with credentials: "include".
 *  - Money values are strings from the backend ("34500.00"). Never compute with them in the UI.
 */
import { adminRoutes, authRoutes, guestRoutes, paymentRoutes, type ResourceRoutes } from "./routes";
import type { ApiMessage, Paginated, UUID, WriteResponse } from "../types/common";
import type {
  AddToCartInput,
  BrandListParams,
  Cart,
  CartItemRecord,
  CategoryListParams,
  GuestBrand,
  GuestCategory,
  GuestCity,
  GuestInquiryType,
  GuestProduct,
  GuestProductDetail,
  GuestProductVariant,
  GuestStoreInfo,
  InitiatePaymentInput,
  InitiatePaymentResponse,
  InquiryInput,
  Order,
  Payment,
  PlaceOrderInput,
  ProductListParams,
  ProductVariantListParams,
  UpdateCartLineInput,
} from "../types/guest";
import type {
  AdminBrand,
  AdminCategory,
  AdminCity,
  AdminColor,
  AdminInfo,
  AdminInquiry,
  AdminInquiryType,
  AdminProduct,
  AdminProductImage,
  AdminProductVariant,
  AdminSize,
  BrandAdminParams,
  BrandInput,
  CategoryAdminParams,
  CategoryInput,
  CityAdminParams,
  CityInput,
  ColorAdminParams,
  ColorInput,
  InfoAdminParams,
  InfoInput,
  InquiryAdminParams,
  InquiryTypeAdminParams,
  InquiryTypeInput,
  InquiryUpdateInput,
  LoginInput,
  LoginResponse,
  ProductAdminParams,
  ProductImageAdminParams,
  ProductImageInput,
  ProductInput,
  ProductVariantAdminParams,
  ProductVariantInput,
  SizeAdminParams,
  SizeInput,
  AdminSupplier, 
  SupplierInput,
  SupplierAdminParams,
  ResetPasswordInput, AdminOrder, OrderAdminParams, OrderUpdateInput, AdminOverview
} from "../types/admin";

// ===========================================================================
// Config
// ===========================================================================
function getBaseUrl(): string {
  // Browser: same-origin /api proxy, so the guest session cookie is first-party.
  // Server (server components): call Django directly.
  const base =
    typeof window === "undefined"
      ? process.env.API_URL ?? process.env.NEXT_PUBLIC_API_BASE_URL
      : process.env.NEXT_PUBLIC_API_BASE_URL;
  if (!base) {
    throw new Error("NEXT_PUBLIC_API_BASE_URL is not set. Add it to your .env file.");
  }
  return base.replace(/\/+$/, "");
}

// ===========================================================================
// Errors
// ===========================================================================
/**
 * Backend error bodies come in a few shapes:
 *   {"message": "..."}                    custom messages (409 conflicts, invalid filter, ...)
 *   {"detail": "..."}                     DRF auth / throttling / not found
 *   {"field": ["msg", ...]}               validation, including {"cart": ["Your cart is empty."]}
 *   {"quantity": "msg"}                   cart validation
 */
function extractMessage(data: unknown): string | undefined {
  if (data == null) return undefined;
  if (typeof data === "string") return data.trim().startsWith("<") ? undefined : data;
  if (Array.isArray(data)) {
    const parts = data.map(extractMessage).filter(Boolean);
    return parts.length ? parts.join(" ") : undefined;
  }
  if (typeof data === "object") {
    const obj = data as Record<string, unknown>;
    if (typeof obj.message === "string") return obj.message;
    if (typeof obj.detail === "string") return obj.detail;
    for (const value of Object.values(obj)) {
      const msg = extractMessage(value);
      if (msg) return msg;
    }
  }
  return undefined;
}

export class ApiError extends Error {
  readonly status: number;
  readonly data: unknown;

  constructor(status: number, data: unknown, fallback?: string) {
    super(extractMessage(data) ?? fallback ?? `Request failed (${status})`);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }

  /** First message per field, ready to show under form inputs: { phone_number: "Enter a valid phone number." } */
  get fieldErrors(): Record<string, string> {
    const out: Record<string, string> = {};
    if (this.data && typeof this.data === "object" && !Array.isArray(this.data)) {
      for (const [key, value] of Object.entries(this.data as Record<string, unknown>)) {
        if (key === "message" || key === "detail") continue;
        const msg = extractMessage(value);
        if (msg) out[key] = msg;
      }
    }
    return out;
  }

  get isNetworkError() {
    return this.status === 0;
  }
  get isUnauthorized() {
    return this.status === 401;
  }
  get isForbidden() {
    return this.status === 403;
  }
  get isNotFound() {
    return this.status === 404;
  }
  /** 409: e.g. deleting something that is still in use. */
  get isConflict() {
    return this.status === 409;
  }
  get isThrottled() {
    return this.status === 429;
  }
}

/** Safe message for toasts / alerts from anything thrown. */
export function getErrorMessage(error: unknown, fallback = "Something went wrong. Please try again."): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

// ===========================================================================
// Admin token storage (browser only)
// localStorage is simple but readable by any script on the page. For stricter security, keep the
// tokens in httpOnly cookies set by Next.js route handlers instead.
// ===========================================================================
const ACCESS_KEY = "admin_access_token";
const REFRESH_KEY = "admin_refresh_token";

const storage = {
  get: (key: string): string | null => {
    if (typeof window === "undefined") return null;
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set: (key: string, value: string) => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(key, value);
    } catch {
      /* storage unavailable (private mode, quota) */
    }
  },
  remove: (key: string) => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.removeItem(key);
    } catch {
      /* ignore */
    }
  },
};

export const tokenStore = {
  getAccess: () => storage.get(ACCESS_KEY),
  getRefresh: () => storage.get(REFRESH_KEY),
  set(access: string, refresh?: string) {
    storage.set(ACCESS_KEY, access);
    if (refresh) storage.set(REFRESH_KEY, refresh);
  },
  clear() {
    storage.remove(ACCESS_KEY);
    storage.remove(REFRESH_KEY);
  },
};

let unauthorizedHandler: (() => void) | null = null;

/** Called when an admin request is still 401 after a refresh attempt. Typically: redirect to /admin/login. */
export function setUnauthorizedHandler(handler: (() => void) | null) {
  unauthorizedHandler = handler;
}

// ===========================================================================
// Core request
// ===========================================================================
type HttpMethod = "GET" | "POST" | "PATCH" | "DELETE";
type NextInit = RequestInit & { next?: { revalidate?: number | false; tags?: string[] } };

export interface RequestOptions {
  /** Query string. undefined / null / "" values are dropped; booleans become "true" / "false". */
  params?: object;
  /** Plain objects are sent as JSON. FormData is sent as multipart (use it for image uploads). */
  body?: unknown;
  /** Send the admin Bearer token and auto-refresh it on 401. */
  auth?: boolean;
  signal?: AbortSignal;
  headers?: HeadersInit;
  /** Passed straight to fetch, e.g. { next: { revalidate: 60 } } for cached public catalog reads in Next.js. */
  init?: NextInit;
}

function buildUrl(path: string, params?: object): string {
  const search = new URLSearchParams();
  if (params) {
    for (const [key, value] of Object.entries(params as Record<string, unknown>)) {
      if (value === undefined || value === null || value === "") continue;
      search.append(key, String(value));
    }
  }
  const qs = search.toString();
  return `${getBaseUrl()}${path}${qs ? `?${qs}` : ""}`;
}

async function parseBody(res: Response): Promise<unknown> {
  if (res.status === 204) return undefined;
  const text = await res.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

let refreshPromise: Promise<boolean> | null = null;

/** One refresh at a time, even if several requests hit 401 together. */
function refreshAccessToken(): Promise<boolean> {
  const refresh = tokenStore.getRefresh();
  if (!refresh) return Promise.resolve(false);

  refreshPromise ??= (async () => {
    try {
      const res = await fetch(buildUrl(authRoutes.refresh()), {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ refresh }),
      });
      if (!res.ok) return false;
      const data = (await res.json()) as Record<string, string | undefined>;
      const access = data.access ?? data.access_token;
      if (!access) return false;
      tokenStore.set(access, data.refresh ?? data.refresh_token ?? refresh);
      return true;
    } catch {
      return false;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export async function request<T>(method: HttpMethod, path: string, options: RequestOptions = {}): Promise<T> {
  const { params, body, auth = false, signal, headers, init } = options;

  const send = async (): Promise<Response> => {
    const h = new Headers(headers);
    h.set("Accept", "application/json");

    let payload: BodyInit | undefined;
    if (body instanceof FormData) {
      payload = body; // the browser sets the multipart boundary itself
    } else if (body !== undefined) {
      h.set("Content-Type", "application/json");
      payload = JSON.stringify(body);
    }

    if (auth) {
      const token = tokenStore.getAccess();
      if (token) h.set("Authorization", `Bearer ${token}`);
    }

    try {
      return await fetch(buildUrl(path, params), {
        credentials: "include", // guest cart/order session cookie
        ...init,
        method,
        headers: h,
        body: payload,
        signal,
      });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") throw error;
      throw new ApiError(0, null, "Network error. Check your connection and try again.");
    }
  };

  let res = await send();

  if (res.status === 401 && auth && (await refreshAccessToken())) {
    res = await send();
  }

  const data = await parseBody(res);

  if (!res.ok) {
    if (res.status === 401 && auth) {
      tokenStore.clear();
      unauthorizedHandler?.();
    }
    throw new ApiError(res.status, data);
  }

  return data as T;
}

/** Low-level helpers, if you ever need an endpoint that isn't wrapped below. */
export const api = {
  get: <T>(path: string, options?: RequestOptions) => request<T>("GET", path, options),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) => request<T>("POST", path, { ...options, body }),
  patch: <T>(path: string, body?: unknown, options?: RequestOptions) => request<T>("PATCH", path, { ...options, body }),
  delete: <T>(path: string, options?: RequestOptions) => request<T>("DELETE", path, options),
};

// ===========================================================================
// Auth
// ===========================================================================
export const authApi = {
  /** Logs the admin in and stores the tokens. */
  async login(input: LoginInput): Promise<LoginResponse> {
    const res = await request<LoginResponse>("POST", authRoutes.login(), { body: input });
    tokenStore.set(res.access_token, res.refresh_token);
    return res;
  },
  logout() {
    tokenStore.clear();
  },
  isAuthenticated: () => Boolean(tokenStore.getAccess()),
  // lib/api.ts, inside authApi (import ResetPasswordInput too)
  requestPasswordOtp: (email: string) =>
    request<ApiMessage>("POST", authRoutes.passwordOtp(), { body: { email } }),
  verifyPasswordOtp: (email: string, otp: string) =>
    request<{ reset_token: string }>("POST", authRoutes.passwordVerify(), { body: { email, otp } }),
  resetPassword: (input: ResetPasswordInput) =>
    request<ApiMessage>("POST", authRoutes.passwordReset(), { body: input }),
};

// ===========================================================================
// Guest (storefront)
// ===========================================================================
type Opts = Pick<RequestOptions, "signal" | "init">;

export const guestApi = {
  catalog: {
    categories: (params?: CategoryListParams, opts?: Opts) =>
      request<GuestCategory[]>("GET", guestRoutes.categories(), { params, ...opts }),

    brands: (params?: BrandListParams, opts?: Opts) =>
      request<GuestBrand[]>("GET", guestRoutes.brands(), { params, ...opts }),

    cities: (opts?: Opts) => request<GuestCity[]>("GET", guestRoutes.cities(), opts),

    /** Returns {} until the admin has created the store info. */
    info: (opts?: Opts) => request<GuestStoreInfo | Record<string, never>>("GET", guestRoutes.info(), opts),

    inquiryTypes: (opts?: Opts) => request<GuestInquiryType[]>("GET", guestRoutes.inquiryTypes(), opts),

    products: (params?: ProductListParams, opts?: Opts) =>
      request<Paginated<GuestProduct>>("GET", guestRoutes.products(), { params, ...opts }),

    product: (id: UUID, opts?: Opts) => request<GuestProductDetail>("GET", guestRoutes.product(id), opts),

    variants: (params?: ProductVariantListParams, opts?: Opts) =>
      request<Paginated<GuestProductVariant>>("GET", guestRoutes.productVariants(), { params, ...opts }),
  },

  cart: {
    /** Pass a city id to get delivery_fee and total as well. */
    get: (cityId?: UUID, opts?: Opts) =>
      request<Cart>("GET", guestRoutes.cart(), { params: { city: cityId }, ...opts }),

    /** Adds a variant, or merges into its existing line. */
    add: (input: AddToCartInput, opts?: Opts) =>
      request<WriteResponse<CartItemRecord>>("POST", guestRoutes.cart(), { body: input, ...opts }),

    updateQuantity: (lineId: UUID, input: UpdateCartLineInput, opts?: Opts) =>
      request<WriteResponse<CartItemRecord>>("PATCH", guestRoutes.cartLine(lineId), { body: input, ...opts }),

    remove: (lineId: UUID, opts?: Opts) => request<void>("DELETE", guestRoutes.cartLine(lineId), opts),
  },

  orders: {
    place: (input: PlaceOrderInput, opts?: Opts) =>
      request<WriteResponse<Order>>("POST", guestRoutes.orders(), { body: input, ...opts }),

    /** Orders placed from this browser session. */
    list: (opts?: Opts) => request<Order[]>("GET", guestRoutes.orders(), opts),

    get: (id: UUID, opts?: Opts) => request<Order>("GET", guestRoutes.order(id), opts),
  },

  inquiries: {
    submit: (input: InquiryInput, opts?: Opts) =>
      request<ApiMessage>("POST", guestRoutes.inquiry(), { body: input, ...opts }),
  },

  /** M-Pesa STK Push. Session-cookie bound like orders, so call from the browser only. */
  payments: {
    /**
     * Sends the PIN prompt to the order's phone number.
     * 409 ApiError: an attempt is already pending; its id is in `error.data.payment_id`.
     * 400: order not pending / amount not a whole KES number / bad phone. 502: Safaricom unreachable.
     */
    initiate: (input: InitiatePaymentInput, opts?: Opts) =>
      request<InitiatePaymentResponse>("POST", paymentRoutes.initiate(), { body: input, ...opts }),

    /** Poll this until status leaves "pending". */
    status: (paymentId: UUID, opts?: Opts) => request<Payment>("GET", paymentRoutes.status(paymentId), opts),
  },
};

// ===========================================================================
// Admin (inventory)
// ===========================================================================
const readable = <T, P extends object>(routes: ResourceRoutes) => ({
  list: (params?: P, opts?: Opts) =>
    request<Paginated<T>>("GET", routes.list(), { auth: true, params, ...opts }),
  get: (id: UUID, opts?: Opts) => request<T>("GET", routes.detail(id), { auth: true, ...opts }),
});

/** Pass FormData instead of the plain object when uploading an image. */
const creatable = <T, C>(routes: ResourceRoutes) => ({
  create: (input: C | FormData, opts?: Opts) =>
    request<WriteResponse<T>>("POST", routes.list(), { auth: true, body: input, ...opts }),
});

const updatable = <T, U>(routes: ResourceRoutes) => ({
  update: (id: UUID, input: U | FormData, opts?: Opts) =>
    request<WriteResponse<T>>("PATCH", routes.detail(id), { auth: true, body: input, ...opts }),
});

/** A 409 ApiError means the item is still in use. Deactivate it (is_active: false) instead. */
const removable = (routes: ResourceRoutes) => ({
  remove: (id: UUID, opts?: Opts) => request<ApiMessage>("DELETE", routes.detail(id), { auth: true, ...opts }),
});

export const adminApi = {
  // lib/api.ts, inside adminApi (and add the three types to the import)
  supplier: {
    ...readable<AdminSupplier, SupplierAdminParams>(adminRoutes.supplier),
    ...creatable<AdminSupplier, SupplierInput>(adminRoutes.supplier),
    ...updatable<AdminSupplier, Partial<SupplierInput>>(adminRoutes.supplier),
    ...removable(adminRoutes.supplier),
  },
  category: {
    ...readable<AdminCategory, CategoryAdminParams>(adminRoutes.category),
    ...creatable<AdminCategory, CategoryInput>(adminRoutes.category),
    ...updatable<AdminCategory, Partial<CategoryInput>>(adminRoutes.category),
    ...removable(adminRoutes.category),
  },
  brand: {
    ...readable<AdminBrand, BrandAdminParams>(adminRoutes.brand),
    ...creatable<AdminBrand, BrandInput>(adminRoutes.brand),
    ...updatable<AdminBrand, Partial<BrandInput>>(adminRoutes.brand),
    ...removable(adminRoutes.brand),
  },
  color: {
    ...readable<AdminColor, ColorAdminParams>(adminRoutes.color),
    ...creatable<AdminColor, ColorInput>(adminRoutes.color),
    ...updatable<AdminColor, Partial<ColorInput>>(adminRoutes.color),
    ...removable(adminRoutes.color),
  },
  size: {
    ...readable<AdminSize, SizeAdminParams>(adminRoutes.size),
    ...creatable<AdminSize, SizeInput>(adminRoutes.size),
    ...updatable<AdminSize, Partial<SizeInput>>(adminRoutes.size),
    ...removable(adminRoutes.size),
  },
  productImage: {
    ...readable<AdminProductImage, ProductImageAdminParams>(adminRoutes.productImage),
    ...creatable<AdminProductImage, ProductImageInput>(adminRoutes.productImage),
    ...updatable<AdminProductImage, Partial<ProductImageInput>>(adminRoutes.productImage),
    ...removable(adminRoutes.productImage),
  },
  product: {
    ...readable<AdminProduct, ProductAdminParams>(adminRoutes.product),
    ...creatable<AdminProduct, ProductInput>(adminRoutes.product),
    ...updatable<AdminProduct, Partial<ProductInput>>(adminRoutes.product),
    ...removable(adminRoutes.product),
  },
  productVariant: {
    ...readable<AdminProductVariant, ProductVariantAdminParams>(adminRoutes.productVariant),
    ...creatable<AdminProductVariant, ProductVariantInput>(adminRoutes.productVariant),
    ...updatable<AdminProductVariant, Partial<ProductVariantInput>>(adminRoutes.productVariant),
    ...removable(adminRoutes.productVariant),
  },
  city: {
    ...readable<AdminCity, CityAdminParams>(adminRoutes.city),
    ...creatable<AdminCity, CityInput>(adminRoutes.city),
    ...updatable<AdminCity, Partial<CityInput>>(adminRoutes.city),
    ...removable(adminRoutes.city),
  },
  inquiryType: {
    ...readable<AdminInquiryType, InquiryTypeAdminParams>(adminRoutes.inquiryType),
    ...creatable<AdminInquiryType, InquiryTypeInput>(adminRoutes.inquiryType),
    ...updatable<AdminInquiryType, Partial<InquiryTypeInput>>(adminRoutes.inquiryType),
    ...removable(adminRoutes.inquiryType),
  },
  /** Created by guests. Admin can read, archive (PATCH is_active) and delete. */
  inquiry: {
    ...readable<AdminInquiry, InquiryAdminParams>(adminRoutes.inquiry),
    ...updatable<AdminInquiry, InquiryUpdateInput>(adminRoutes.inquiry),
    ...removable(adminRoutes.inquiry),
  },
  /** Singleton store info: create once, then update. No delete. */
  info: {
    ...readable<AdminInfo, InfoAdminParams>(adminRoutes.info),
    ...creatable<AdminInfo, InfoInput>(adminRoutes.info),
    ...updatable<AdminInfo, Partial<InfoInput>>(adminRoutes.info),
  },

  order: {
    ...readable<AdminOrder, OrderAdminParams>(adminRoutes.order),
    ...updatable<AdminOrder, OrderUpdateInput>(adminRoutes.order),
  },
  overview: (opts?: Opts) => request<AdminOverview>("GET", adminRoutes.overview(), { auth: true, ...opts }),
};