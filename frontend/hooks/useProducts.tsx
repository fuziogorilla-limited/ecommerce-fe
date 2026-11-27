"use client";

// hooks/useProducts.tsx
// Every data hook for the storefront and the admin auth flow lives here.

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ApiError, authApi, guestApi } from "@/lib/api";
import { SITE, mediaUrl } from "@/lib/site";
import type {
  Brand, CartItem, CartItemPayload, Category, City, Info, InquiryPayload,
  Product, ProductCard, ProductVariant,
} from "@/types/products";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
/* ---------------------------- Generic fetch ------------------------- */

interface FetchState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

function errorMessage(e: unknown) {
  if (e instanceof ApiError) return e.message;
  if (e instanceof Error) return e.message;
  return "Something went wrong";
}

/** `fetcher` must be a stable reference (e.g. guestApi.categories). */
function useFetch<T>(fetcher: (signal?: AbortSignal) => Promise<T>) {
  const [state, setState] = useState<FetchState<T>>({ data: null, loading: true, error: null });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetcher(controller.signal)
      .then((data) => setState({ data, loading: false, error: null }))
      .catch((e) => {
        if (controller.signal.aborted) return;
        setState({ data: null, loading: false, error: errorMessage(e) });
      });
    return () => controller.abort();
  }, [fetcher, tick]);

  const refetch = useCallback(() => {
    setState((s) => ({ ...s, loading: true, error: null }));
    setTick((t) => t + 1);
  }, []);

  return { ...state, refetch };
}

/* ------------------------------ Catalogue --------------------------- */

export function useCategories() {
  const { data, ...rest } = useFetch<Category[]>(guestApi.categories);
  const categories = useMemo(() => (data ?? []).filter((c) => c.is_active), [data]);
  return { categories, ...rest };
}

export function useBrands() {
  const { data, ...rest } = useFetch<Brand[]>(guestApi.brands);
  const brands = useMemo(() => (data ?? []).filter((b) => b.is_active), [data]);
  const promotedBrands = useMemo(() => brands.filter((b) => b.promote), [brands]);
  return { brands, promotedBrands, ...rest };
}

export function useCities() {
  const { data, ...rest } = useFetch<City[]>(guestApi.cities);
  const cities = useMemo(() => (data ?? []).filter((c) => c.is_active), [data]);
  return { cities, ...rest };
}

export function useInfo() {
  const { data, ...rest } = useFetch<Info[]>(guestApi.info);
  return { info: data?.[0] ?? null, ...rest };
}

export function useProductVariants() {
  const { data, ...rest } = useFetch<ProductVariant[]>(guestApi.productVariants);
  const variants = useMemo(() => (data ?? []).filter((v) => v.is_active), [data]);
  const promotedVariants = useMemo(() => variants.filter((v) => v.promote), [variants]);
  return { variants, promotedVariants, ...rest };
}

/** Products merged with their variants (image url + lowest price). */
export function useProducts() {
  const p = useFetch<Product[]>(guestApi.products);
  const v = useProductVariants();

  const products = useMemo<ProductCard[]>(() => {
    const byProduct = new Map<string, ProductVariant[]>();
    v.variants.forEach((variant) => {
      const pid = typeof variant.product === "string" ? variant.product : variant.product.id;
      byProduct.set(pid, [...(byProduct.get(pid) ?? []), variant]);
    });

    return (p.data ?? [])
      .filter((prod) => prod.is_active)
      .map((prod) => {
        const variants = byProduct.get(prod.id) ?? [];
        const prices = variants.map((x) => Number(x.selling_price)).filter((n) => !Number.isNaN(n));
        return {
          ...prod,
          variants,
          min_price: prices.length ? Math.min(...prices) : null,
          image_url: typeof prod.image === "object" && prod.image ? mediaUrl(prod.image.image) : null,
        };
      });
  }, [p.data, v.variants]);

  return {
    products,
    loading: p.loading || v.loading,
    error: p.error ?? v.error,
    refetch: () => {
      p.refetch();
      v.refetch();
    },
  };
}

export function useFeaturedProducts() {
  const { products, ...rest } = useProducts();
  const featured = useMemo(() => products.filter((x) => x.feature), [products]);
  return { products: featured, ...rest };
}

/* -------------------------------- Cart ------------------------------ */

export function useCartState() {
  const { data, loading, error, refetch } = useFetch<CartItem[]>(guestApi.cart.list);
  const [items, setItems] = useState<CartItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  // keep a local copy so add/update/remove feel instant
  useEffect(() => {
    if (data) setItems(data);
  }, [data]);

  const run = useCallback(async (fn: () => Promise<void>) => {
    setBusy(true);
    setActionError(null);
    try {
      await fn();
    } catch (e) {
      setActionError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }, []);

  const add = useCallback(
    (payload: CartItemPayload) =>
      run(async () => {
        const res = await guestApi.cart.add(payload);
        const saved = res.data as CartItem | undefined;
        if (!saved) return;
        setItems((prev) =>
          prev.some((i) => i.id === saved.id)
            ? prev.map((i) => (i.id === saved.id ? saved : i))
            : [...prev, saved]
        );
      }),
    [run]
  );

  const update = useCallback(
    (id: string, quantity: number) =>
      run(async () => {
        const res = await guestApi.cart.update(id, { quantity });
        if (res.data) setItems((prev) => prev.map((i) => (i.id === id ? (res.data as CartItem) : i)));
      }),
    [run]
  );

  const remove = useCallback(
    (id: string) =>
      run(async () => {
        await guestApi.cart.remove(id);
        setItems((prev) => prev.filter((i) => i.id !== id));
      }),
    [run]
  );
  

  const count = useMemo(() => items.reduce((sum, i) => sum + i.quantity, 0), [items]);

  return { items, count, loading, busy, error: error ?? actionError, add, update, remove, refetch };
}
type CartValue = ReturnType<typeof useCartState>;
const CartContext = createContext<CartValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const cart = useCartState();
  return <CartContext.Provider value={cart}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
/* ------------------------------ Inquiry ----------------------------- */

export function useSendInquiry() {
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const send = useCallback(async (payload: InquiryPayload) => {
    setSending(true);
    setError(null);
    setSent(false);
    try {
      await guestApi.sendInquiry(payload);
      setSent(true);
      return true;
    } catch (e) {
      setError(errorMessage(e));
      return false;
    } finally {
      setSending(false);
    }
  }, []);

  return { send, sending, sent, error };
}

/* --------------------------- Contact details ------------------------ */

export interface HourRow {
  label: string;
  value: string;
}

const DEFAULT_HOURS: HourRow[] = [
  { label: "Monday – Friday", value: "8:00 AM – 5:00 PM" },
  { label: "Saturday", value: "9:00 AM – 1:00 PM" },
];

function formatHours(hours: Info["working_hrs"] | undefined): HourRow[] {
  if (!hours || typeof hours !== "object" || Array.isArray(hours) || Object.keys(hours).length === 0) {
    return DEFAULT_HOURS;
  }
  return Object.entries(hours).map(([day, v]) => {
    const label = day.charAt(0).toUpperCase() + day.slice(1).replace(/[_-]/g, " ");
    if (typeof v === "string") return { label, value: v };
    if (v?.closed) return { label, value: "Closed" };
    return { label, value: `${v.open} – ${v.close}` };
  });
}

/** Contact info from the API (/guest/info/) with safe fallbacks. */
export function useContactInfo() {
  const { info, loading } = useInfo();

  return useMemo(() => {
    const whatsapp = (info?.whatsapp_number || SITE.whatsapp).replace(/\D/g, "");
    const phone = info?.phone_number || SITE.phone;
    const email = info?.email || SITE.email;
    return {
      loading,
      phone,
      phoneHref: `tel:${phone.replace(/[^\d+]/g, "")}`,
      email,
      emailHref: `mailto:${email}`,
      whatsapp,
      wa: (message: string) => `https://wa.me/${whatsapp}?text=${encodeURIComponent(message)}`,
      hours: formatHours(info?.working_hrs),
    };
  }, [info, loading]);
}
/* ============================ Admin authentication ======================== */

export const ADMIN_LOGIN = "/admin";
export const ADMIN_HOME = "/admin/dashboard/overview";
export const OTP_LENGTH = 6;
const RESEND_SECONDS = 60;
const MIN_PASSWORD = 8;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type AuthView = "login" | "email" | "otp" | "reset";

/** Sign-in + forgot-password (email -> OTP -> new password) flow. */
export function useAdminAuth() {
  const router = useRouter();
  const [view, setView] = useState<AuthView>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [cooldown, setCooldown] = useState(0);

  // already signed in -> straight to the dashboard
  useEffect(() => {
    if (authApi.isLoggedIn()) router.replace(ADMIN_HOME);
  }, [router]);

  // resend countdown
  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const go = useCallback((v: AuthView, note = "") => {
    setView(v);
    setError("");
    setInfo(note);
  }, []);

  /** Shared busy / error handling for every API step. */
  const run = useCallback(async (fn: () => Promise<void>) => {
    setBusy(true);
    setError("");
    setInfo("");
    try {
      await fn();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }, []);

  const emailOk = useCallback(() => {
    if (!EMAIL_RE.test(email.trim())) {
      setError("Enter a valid email address.");
      return false;
    }
    return true;
  }, [email]);

  const signIn = useCallback(
    (e?: React.FormEvent) => {
      e?.preventDefault();
      if (!emailOk()) return;
      if (!password) return setError("Enter your password.");
      return run(async () => {
        await authApi.login({ email: email.trim(), password });
        router.replace(ADMIN_HOME);
      });
    },
    [email, emailOk, password, router, run]
  );

  const sendOtp = useCallback(
    (e?: React.FormEvent) => {
      e?.preventDefault();
      if (!emailOk()) return;
      return run(async () => {
        await authApi.forgotPassword(email.trim());
        setOtp("");
        setCooldown(RESEND_SECONDS);
        go("otp", `We sent a ${OTP_LENGTH}-digit code to ${email.trim()}.`);
      });
    },
    [email, emailOk, go, run]
  );

  const verifyOtp = useCallback(
    (e?: React.FormEvent) => {
      e?.preventDefault();
      if (otp.length !== OTP_LENGTH) return setError(`Enter the ${OTP_LENGTH}-digit code.`);
      return run(async () => {
        await authApi.verifyOtp(email.trim(), otp);
        go("reset");
      });
    },
    [email, go, otp, run]
  );

  const resetPassword = useCallback(
    (e?: React.FormEvent) => {
      e?.preventDefault();
      if (newPassword.length < MIN_PASSWORD) return setError(`Password must be at least ${MIN_PASSWORD} characters.`);
      if (newPassword !== confirmPassword) return setError("Passwords do not match.");
      return run(async () => {
        await authApi.resetPassword(email.trim(), otp, newPassword);
        setPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setOtp("");
        go("login", "Password updated. Sign in with your new password.");
      });
    },
    [confirmPassword, email, go, newPassword, otp, run]
  );

  return {
    view, go, busy, error, info, cooldown,
    email, setEmail, password, setPassword,
    otp, setOtp, newPassword, setNewPassword, confirmPassword, setConfirmPassword,
    signIn, sendOtp, verifyOtp, resetPassword,
  };
}

/** Use once in the dashboard shell: sends signed-out visitors to the login page. */
export function useAdminGuard() {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!authApi.isLoggedIn()) router.replace(ADMIN_LOGIN);
    else setReady(true);
  }, [router]);

  const logout = useCallback(() => {
    authApi.logout();
    router.replace(ADMIN_LOGIN);
  }, [router]);

  return { ready, logout };
}



// hooks/useProducts.tsx  — ADDITIONS
//
// 1) Replace the existing next/navigation import at the top of the file with:
//
//      import { usePathname, useRouter, useSearchParams } from "next/navigation";
//
// 2) Paste everything below into useProducts.tsx, right after useFeaturedProducts().

/* ------------------------ Brand filter / catalogue ------------------ */

export const ALL_BRANDS = "all";

/** A product's brand can come back as a UUID or as a nested object. */
function brandIdOf(p: Product): string | null {
  if (!p.brand) return null;
  return typeof p.brand === "string" ? p.brand : p.brand.id;
}

/**
 * Product listing with a brand filter.
 * The selected brand lives in the URL (?brand=<id>) so a filtered view can be
 * shared or bookmarked, and the back button works.
 * Must be rendered under a <Suspense> boundary (useSearchParams).
 */
export function useCatalogue() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const { products: all, loading, error, refetch } = useProducts();
  const { brands, loading: brandsLoading } = useBrands();

  // Only offer brands that actually have products, with a count for each.
  const brandOptions = useMemo(() => {
    const counts = new Map<string, number>();
    all.forEach((p) => {
      const id = brandIdOf(p);
      if (id) counts.set(id, (counts.get(id) ?? 0) + 1);
    });
    return brands
      .filter((b) => counts.has(b.id))
      .map((b) => ({ ...b, count: counts.get(b.id) ?? 0 }));
  }, [all, brands]);

  // Ignore a stale/unknown ?brand= once brands have loaded.
  const requested = searchParams.get("brand") ?? ALL_BRANDS;
  const selectedBrand =
    brandsLoading || brandOptions.some((b) => b.id === requested) ? requested : ALL_BRANDS;

  const products = useMemo(
    () => (selectedBrand === ALL_BRANDS ? all : all.filter((p) => brandIdOf(p) === selectedBrand)),
    [all, selectedBrand]
  );

  const setBrand = useCallback(
    (id: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (id === ALL_BRANDS) params.delete("brand");
      else params.set("brand", id);
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  const brandName = useCallback(
    (p: Product) => {
      if (p.brand && typeof p.brand === "object") return p.brand.name;
      const id = brandIdOf(p);
      return brands.find((b) => b.id === id)?.name ?? null;
    },
    [brands]
  );

  return {
    products,
    total: all.length,
    brandOptions,
    selectedBrand,
    setBrand,
    brandName,
    loading,
    error,
    refetch,
  };
}

/* ------------------------- Single product + variants ---------------- */

/** One product with its active variants (cheapest first). */
export function useProduct(id: string | undefined) {
  const { products, loading, error, refetch } = useProducts();
  const { brands } = useBrands();

  const product = useMemo(() => products.find((p) => p.id === id) ?? null, [products, id]);

  const variants = useMemo(
    () =>
      product
        ? [...product.variants].sort((a, b) => Number(a.selling_price) - Number(b.selling_price))
        : [],
    [product]
  );

  const brand = useMemo(() => {
    if (!product?.brand) return null;
    if (typeof product.brand === "object") return product.brand;
    const brandId = product.brand;
    return brands.find((b) => b.id === brandId) ?? null;
  }, [product, brands]);

  return {
    product,
    variants,
    brand,
    loading,
    error,
    refetch,
    notFound: !loading && !error && !product,
  };
}



// hooks/useProducts.tsx — ADDITIONS FOR THE ADMIN AREA
//
// 1) Add `ApiMessage` to the type import at the top of the file:
//      import type { ApiMessage, Brand, CartItem, ... } from "@/types/products";
//    (only needed if you keep the AdminCrudApi types below; they use `unknown`, so it is optional)
//
// 2) Paste everything below at the END of useProducts.tsx
//    (it reuses ApiError, errorMessage, authApi, useFetch, EMAIL_RE, OTP_LENGTH,
//     MIN_PASSWORD, RESEND_SECONDS, ADMIN_LOGIN already defined in that file).

/* ============================ Admin CRUD ============================ */

/** Turns DRF validation errors ({ name: ["already exists"] }) into one readable line. */
function adminErrorMessage(e: unknown): string {
  if (e instanceof ApiError) {
    const parts: string[] = [];
    if (e.body) {
      for (const [key, value] of Object.entries(e.body)) {
        if (key === "message" || key === "detail") continue;
        const text = Array.isArray(value) ? value.join(" ") : typeof value === "string" ? value : JSON.stringify(value);
        parts.push(`${key.replace(/_/g, " ")}: ${text}`);
      }
    }
    if (parts.length) return parts.join(" · ");
    if (e.status === 403) return "You don't have permission to do that.";
    if (e.status >= 500) return "The server couldn't complete that request. If this item is in use elsewhere, remove it from there first.";
  }
  return errorMessage(e);
}

export interface AdminCrudApi<T, P> {
  list: (signal?: AbortSignal) => Promise<T[]>;
  create: (data: P) => Promise<unknown>;
  update: (id: string, data: Partial<P>) => Promise<unknown>;
  remove: (id: string) => Promise<unknown>;
}

export interface AdminCrud<T, P> {
  items: T[];
  loading: boolean; // true only for the first load (not while refreshing after a save)
  error: string | null;
  busy: boolean;
  actionError: string | null;
  clearActionError: () => void;
  refetch: () => void;
  create: (payload: P) => Promise<boolean>;
  update: (id: string, payload: Partial<P>) => Promise<boolean>;
  remove: (id: string) => Promise<boolean>;
}

/**
 * List + create/update/delete for any admin resource.
 * Pass one of the `inventoryApi.*` objects (stable reference).
 * Every successful change reloads the list so the table never drifts from the server.
 */
export function useAdminCrud<T, P>(api: AdminCrudApi<T, P>): AdminCrud<T, P> {
  const router = useRouter();
  const { data, loading, error, refetch } = useFetch<T[]>(api.list);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const mutate = useCallback(
    async (fn: () => Promise<unknown>) => {
      setBusy(true);
      setActionError(null);
      try {
        await fn();
        refetch();
        return true;
      } catch (e) {
        // token expired -> api.ts already cleared it; send the admin back to sign in
        if (e instanceof ApiError && e.status === 401) router.replace(ADMIN_LOGIN);
        setActionError(adminErrorMessage(e));
        return false;
      } finally {
        setBusy(false);
      }
    },
    [refetch, router]
  );

  const clearActionError = useCallback(() => setActionError(null), []);
  const create = useCallback((p: P) => mutate(() => api.create(p)), [api, mutate]);
  const update = useCallback((id: string, p: Partial<P>) => mutate(() => api.update(id, p)), [api, mutate]);
  const remove = useCallback((id: string) => mutate(() => api.remove(id)), [api, mutate]);

  return {
    items: data ?? [],
    loading: loading && !data,
    error,
    busy,
    actionError,
    clearActionError,
    refetch,
    create,
    update,
    remove,
  };
}

/* ====================== Change password (signed in) ================== */
// There is no "change password" endpoint that takes the current password, so this
// reuses the existing OTP flow: email -> 6-digit code -> new password.
// (Don't use useAdminAuth here: it redirects signed-in users to the dashboard.)

export type PasswordStep = "email" | "otp" | "reset" | "done";

export function useChangePassword() {
  const [step, setStep] = useState<PasswordStep>("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const run = useCallback(async (fn: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(adminErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }, []);

  const sendCode = useCallback(
    (e?: React.FormEvent) => {
      e?.preventDefault();
      if (!EMAIL_RE.test(email.trim())) return setError("Enter a valid email address.");
      return run(async () => {
        await authApi.forgotPassword(email.trim());
        setOtp("");
        setCooldown(RESEND_SECONDS);
        setStep("otp");
      });
    },
    [email, run]
  );

  const verifyCode = useCallback(
    (e?: React.FormEvent) => {
      e?.preventDefault();
      if (otp.length !== OTP_LENGTH) return setError(`Enter the ${OTP_LENGTH}-digit code.`);
      return run(async () => {
        await authApi.verifyOtp(email.trim(), otp);
        setStep("reset");
      });
    },
    [email, otp, run]
  );

  const savePassword = useCallback(
    (e?: React.FormEvent) => {
      e?.preventDefault();
      if (newPassword.length < MIN_PASSWORD) return setError(`Password must be at least ${MIN_PASSWORD} characters.`);
      if (newPassword !== confirmPassword) return setError("Passwords do not match.");
      return run(async () => {
        await authApi.resetPassword(email.trim(), otp, newPassword);
        setNewPassword("");
        setConfirmPassword("");
        setOtp("");
        setStep("done");
      });
    },
    [confirmPassword, email, newPassword, otp, run]
  );

  const restart = useCallback(() => {
    setStep("email");
    setError("");
    setOtp("");
    setNewPassword("");
    setConfirmPassword("");
  }, []);

  return {
    step, busy, error, cooldown,
    email, setEmail, otp, setOtp,
    newPassword, setNewPassword, confirmPassword, setConfirmPassword,
    sendCode, verifyCode, savePassword, restart,
  };
}