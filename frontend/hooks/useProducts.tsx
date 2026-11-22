"use client";

// hooks/useProducts.tsx
// Every data hook for the storefront lives here.

import { useCallback, useEffect, useMemo, useState } from "react";
import { ApiError, guestApi } from "@/lib/api";
import { SITE, mediaUrl } from "@/lib/site";
import type {
  Brand, CartItem, CartItemPayload, Category, City, Info, InquiryPayload,
  Product, ProductCard, ProductVariant,
} from "@/types/products";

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

export function useCart() {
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
        if (res.data) setItems((prev) => [...prev, res.data as CartItem]);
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