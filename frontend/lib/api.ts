// lib/api.ts
import API_ROUTES from "@/lib/routes";
import type {
  ApiErrorBody, ApiMessage, Brand, BrandPayload, CartItem, CartItemPayload,
  Category, CategoryPayload, City, CityPayload, Color, ColorPayload, Info,
  InfoPayload, Inquiry, InquiryPayload, LoginPayload, LoginResponse, Product,
  ProductImage, ProductImagePayload, ProductPayload, ProductVariant,
  ProductVariantPayload, Size, SizePayload, Supplier, SupplierPayload, User,
  UserPayload,
} from "@/types/products";

/* ------------------------- Token storage -------------------------- */

const ACCESS_KEY = "access_token";
const REFRESH_KEY = "refresh_token";
const isBrowser = typeof window !== "undefined";

export const tokens = {
  get access() {
    return isBrowser ? localStorage.getItem(ACCESS_KEY) : null;
  },
  get refresh() {
    return isBrowser ? localStorage.getItem(REFRESH_KEY) : null;
  },
  set(access: string, refresh: string) {
    if (!isBrowser) return;
    localStorage.setItem(ACCESS_KEY, access);
    localStorage.setItem(REFRESH_KEY, refresh);
  },
  clear() {
    if (!isBrowser) return;
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
};

/* ---------------------------- Core fetch --------------------------- */

export class ApiError extends Error {
  status: number;
  body: ApiErrorBody | null;
  constructor(status: number, body: ApiErrorBody | null) {
    super(body?.message || body?.detail || `Request failed (${status})`);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }
}

type Method = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";

interface RequestOptions {
  auth?: boolean; // attach the JWT (admin endpoints). Default false.
  params?: Record<string, string | number | boolean | undefined | null>;
  signal?: AbortSignal;
}

function buildUrl(url: string, params?: RequestOptions["params"]) {
  if (!params) return url;
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") qs.append(k, String(v));
  });
  const s = qs.toString();
  return s ? `${url}?${s}` : url;
}

// Converts a plain object into FormData when it contains a File/Blob
function toBody(data: unknown): { body?: BodyInit; json: boolean } {
  if (data === undefined) return { json: false };
  if (data instanceof FormData) return { body: data, json: false };

  const hasFile =
    typeof data === "object" &&
    data !== null &&
    Object.values(data).some((v) => v instanceof Blob);

  if (hasFile) {
    const fd = new FormData();
    Object.entries(data as Record<string, unknown>).forEach(([k, v]) => {
      if (v === undefined || v === null) return;
      fd.append(k, v instanceof Blob ? v : String(v));
    });
    return { body: fd, json: false };
  }
  return { body: JSON.stringify(data), json: true };
}

async function request<T>(
  method: Method,
  url: string,
  data?: unknown,
  { auth = false, params, signal }: RequestOptions = {}
): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json" };
  const { body, json } = toBody(data);
  if (json) headers["Content-Type"] = "application/json"; // never set it for FormData

  if (auth && tokens.access) headers.Authorization = `Bearer ${tokens.access}`;

  const res = await fetch(buildUrl(url, params), {
    method,
    headers,
    body,
    signal,
    // Required so the Django session cookie (guest cart session_id) is sent/stored.
    // Backend needs CORS_ALLOW_CREDENTIALS=True and a specific CORS origin.
    credentials: "include",
  });

  if (res.status === 204) return undefined as T;

  const text = await res.text();
  const parsed = text ? safeJson(text) : null;

  if (!res.ok) {
    if (res.status === 401 && auth) tokens.clear();
    throw new ApiError(res.status, parsed as ApiErrorBody | null);
  }
  return parsed as T;
}

function safeJson(text: string) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export const api = {
  get: <T>(url: string, opts?: RequestOptions) => request<T>("GET", url, undefined, opts),
  post: <T>(url: string, data?: unknown, opts?: RequestOptions) => request<T>("POST", url, data, opts),
  patch: <T>(url: string, data?: unknown, opts?: RequestOptions) => request<T>("PATCH", url, data, opts),
  put: <T>(url: string, data?: unknown, opts?: RequestOptions) => request<T>("PUT", url, data, opts),
  delete: <T = ApiMessage>(url: string, opts?: RequestOptions) => request<T>("DELETE", url, undefined, opts),
};

/* ------------------------- CRUD factory (admin) -------------------- */

function crud<T, P>(list: string, detail: (id: string) => string) {
  const opts = { auth: true } as const;
  return {
    list: (signal?: AbortSignal) => api.get<T[]>(list, { ...opts, signal }),
    create: (data: P) => api.post<ApiMessage<T>>(list, data, opts),
    update: (id: string, data: Partial<P>) => api.patch<ApiMessage<T>>(detail(id), data, opts),
    remove: (id: string) => api.delete<ApiMessage>(detail(id), opts),
  };
}

/* ------------------------------ Auth ------------------------------- */

export const authApi = {
  async login(payload: LoginPayload) {
    const res = await api.post<LoginResponse>(API_ROUTES.AUTH.LOGIN, payload);
    tokens.set(res.access_token, res.refresh_token);
    return res;
  },
  logout() {
    tokens.clear();
  },
  isLoggedIn: () => !!tokens.access,

  admins: crud<User, UserPayload>(API_ROUTES.AUTH.ADMIN, API_ROUTES.AUTH.ADMIN_DETAIL),
  suppliers: crud<Supplier, SupplierPayload>(API_ROUTES.AUTH.SUPPLIER, API_ROUTES.AUTH.SUPPLIER_DETAIL),
  
  forgotPassword: (email: string) =>
    api.post<ApiMessage>(API_ROUTES.AUTH.FORGOT_PASSWORD, { email }),
  verifyOtp: (email: string, otp: string) =>
    api.post<ApiMessage>(API_ROUTES.AUTH.VERIFY_OTP, { email, otp }),
  resetPassword: (email: string, otp: string, password: string) =>
    api.post<ApiMessage>(API_ROUTES.AUTH.RESET_PASSWORD, { email, otp, new_password: password }),
};

/* ------------------------------ Guest ------------------------------ */

export const guestApi = {
  categories: (signal?: AbortSignal) => api.get<Category[]>(API_ROUTES.GUEST.CATEGORIES, { signal }),
  brands: (signal?: AbortSignal) => api.get<Brand[]>(API_ROUTES.GUEST.BRANDS, { signal }),
  products: (signal?: AbortSignal) => api.get<Product[]>(API_ROUTES.GUEST.PRODUCTS, { signal }),
  productVariants: (signal?: AbortSignal) =>
    api.get<ProductVariant[]>(API_ROUTES.GUEST.PRODUCT_VARIANTS, { signal }),
  cities: (signal?: AbortSignal) => api.get<City[]>(API_ROUTES.GUEST.CITY, { signal }),
  info: (signal?: AbortSignal) => api.get<Info[]>(API_ROUTES.GUEST.INFO, { signal }),
  sendInquiry: (data: InquiryPayload) => api.post<ApiMessage<Inquiry>>(API_ROUTES.GUEST.INQUIRY, data),

  cart: {
    list: (signal?: AbortSignal) => api.get<CartItem[]>(API_ROUTES.GUEST.CART, { signal }),
    add: (data: CartItemPayload) => api.post<ApiMessage<CartItem>>(API_ROUTES.GUEST.CART, data),
    update: (id: string, data: Partial<CartItemPayload>) =>
      api.patch<ApiMessage<CartItem>>(API_ROUTES.GUEST.CART_DETAIL(id), data),
    remove: (id: string) => api.delete(API_ROUTES.GUEST.CART_DETAIL(id)),
  },
};

/* ---------------------------- Inventory ---------------------------- */

const I = API_ROUTES.INVENTORY;

export const inventoryApi = {
  categories: crud<Category, CategoryPayload>(I.CATEGORY, I.CATEGORY_DETAIL),
  brands: crud<Brand, BrandPayload>(I.BRAND, I.BRAND_DETAIL),
  colors: crud<Color, ColorPayload>(I.COLOR, I.COLOR_DETAIL),
  sizes: crud<Size, SizePayload>(I.SIZE, I.SIZE_DETAIL),
  products: crud<Product, ProductPayload>(I.PRODUCT, I.PRODUCT_DETAIL),
  productImages: crud<ProductImage, ProductImagePayload>(I.PRODUCT_IMAGE, I.PRODUCT_IMAGE_DETAIL),
  productVariants: crud<ProductVariant, ProductVariantPayload>(I.PRODUCT_VARIANT, I.PRODUCT_VARIANT_DETAIL),
  cities: crud<City, CityPayload>(I.CITY, I.CITY_DETAIL),
  inquiries: crud<Inquiry, InquiryPayload>(I.INQUIRY, I.INQUIRY_DETAIL),
  info: crud<Info, InfoPayload>(I.INFO, I.INFO_DETAIL),
};

export default api;