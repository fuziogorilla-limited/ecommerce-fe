"use client";

/**
 * hooks/useGuest.ts
 * Storefront hooks, aligned with guest/views.py and guest/services.py.
 *
 * Catalog   useCategories, useBrands, useCities, useStoreInfo, useInquiryTypes,
 *           useProducts, useProduct, useProductVariants
 * Cart      useCart            shared across the whole app (header badge + cart page + checkout)
 * Orders    usePlaceOrder, useOrders, useOrder
 * Contact   useSubmitInquiry
 *
 * Rules these hooks follow:
 *  - Money is never calculated here. Every total comes from the backend, so after any cart
 *    change the cart is re-fetched instead of patched locally.
 *  - Cart and orders depend on the session cookie, so they only work in client components.
 *    For SEO pages (home, product detail) call guestApi.catalog.* in a server component with
 *    { init: { next: { revalidate: 60 } } } and use these hooks for interactive parts.
 */
import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import { ApiError, guestApi } from "@/lib/api";
import { isAbortError, toApiError, useMutation, useQuery } from "@/hooks/useApi";
import { formatHours } from "@/lib/site";
import type { Paginated, UUID } from "@/types/common";
import type {
  BrandListParams,
  Cart,
  CartLine,
  CategoryListParams,
  GuestStoreInfo,
  InquiryInput,
  PlaceOrderInput,
  ProductListParams,
  ProductVariantListParams,
} from "@/types/guest";

const EMPTY: never[] = [];

// ===========================================================================
// Catalog
// ===========================================================================
export const useCategories = (params?: CategoryListParams) =>
  useQuery((signal) => guestApi.catalog.categories(params, { signal }), ["categories", params]);

export const useBrands = (params?: BrandListParams) =>
  useQuery((signal) => guestApi.catalog.brands(params, { signal }), ["brands", params]);

/** Delivery cities with their fee, for the checkout dropdown. */
export const useCities = () => useQuery((signal) => guestApi.catalog.cities({ signal }), "cities");

export const useInquiryTypes = () =>
  useQuery((signal) => guestApi.catalog.inquiryTypes({ signal }), "inquiry-types");

// ---------------------------------------------------------------------------
// Store info: ONE request shared by Header, Footer, Home and Contact (same pattern as the cart)
// ---------------------------------------------------------------------------
interface InfoState {
  info: GuestStoreInfo | null;
  loading: boolean;
  loaded: boolean;
  error: ApiError | null;
}

const INITIAL_INFO_STATE: InfoState = { info: null, loading: false, loaded: false, error: null };
let infoState = INITIAL_INFO_STATE;
const infoListeners = new Set<() => void>();

function setInfoState(patch: Partial<InfoState>) {
  infoState = { ...infoState, ...patch };
  infoListeners.forEach((l) => l());
}

const subscribeInfo = (listener: () => void) => {
  infoListeners.add(listener);
  return () => {
    infoListeners.delete(listener);
  };
};
const getInfoSnapshot = () => infoState;
const getInfoServerSnapshot = () => INITIAL_INFO_STATE;


/** `"x" in data` can't rule out Record<string, never>, so narrow with a guard. */
function isStoreInfo(data: GuestStoreInfo | Record<string, never> | null | undefined): data is GuestStoreInfo {
  return Boolean(data) && typeof (data as GuestStoreInfo).phone_number === "string";
}
async function loadInfo(force = false): Promise<void> {
  if (infoState.loading || (infoState.loaded && !force)) return;
  setInfoState({ loading: true, error: null });
  try {
    const data = await guestApi.catalog.info();
    // The API returns {} until the admin has saved the business info.
    setInfoState({ info: isStoreInfo(data) && "phone_number" in data ? data : null, loaded: true, loading: false });
  } catch (e) {
    setInfoState({ error: toApiError(e), loading: false });
  }
}

/** `info` is null until the admin has created the store info in Configurations. */
export function useStoreInfo() {
  const s = useSyncExternalStore(subscribeInfo, getInfoSnapshot, getInfoServerSnapshot);
  useEffect(() => {
    void loadInfo();
  }, []);
  const refetch = useCallback(() => loadInfo(true), []);
  return { info: s.info, loading: s.loading || (!s.loaded && !s.error), error: s.error, refetch };
}

/** Local Kenyan numbers (0712 345 678) become international (254712345678), which wa.me requires. */
function whatsappDigits(raw: string): string {
  const d = raw.replace(/\D/g, "");
  return /^0\d{9}$/.test(d) ? `254${d.slice(1)}` : d;
}

/**
 * Contact details for the storefront, read from the business info the admin saves in
 * Configurations (phone, WhatsApp, email, opening hours). Values are "" until that exists, so
 * render links conditionally (phone && ...). `wa(message)` builds a ready-to-send WhatsApp link,
 * and falls back to /contact when no WhatsApp number has been saved.
 */
export function useContactInfo() {
  const { info, loading, error, refetch } = useStoreInfo();

  return useMemo(() => {
    const phone = info?.phone_number?.trim() ?? "";
    const email = info?.email?.trim() ?? "";
    const whatsapp = whatsappDigits(info?.whatsapp_number ?? "");
    return {
      phone,
      phoneHref: phone ? `tel:${phone.replace(/[^\d+]/g, "")}` : "",
      email,
      emailHref: email ? `mailto:${email}` : "",
      whatsapp,
      hasWhatsApp: whatsapp !== "",
      wa: (message: string) => (whatsapp ? `https://wa.me/${whatsapp}?text=${encodeURIComponent(message)}` : "/contact"),
      hours: formatHours(info?.working_hrs),
      loading,
      error,
      refetch,
    };
  }, [info, loading, error, refetch]);
}

function pageInfo<T>(data: Paginated<T> | undefined) {
  return {
    items: data?.results ?? (EMPTY as T[]),
    count: data?.count ?? 0,
    hasNext: Boolean(data?.next),
    hasPrev: Boolean(data?.previous),
  };
}

/**
 * useProducts({ category, brand, search: debouncedText, ordering: "min_price", page })
 * Previous results stay visible while the next page / filter loads.
 */
export function useProducts(params?: ProductListParams, options: { enabled?: boolean } = {}) {
  const q = useQuery((signal) => guestApi.catalog.products(params, { signal }), ["products", params], {
    enabled: options.enabled,
    keepPreviousData: true,
  });
  return { ...q, ...pageInfo(q.data) };
}

/** Product with its active variants. `error.isNotFound` when it is inactive or doesn't exist. */
export const useProduct = (id: UUID | undefined) =>
  useQuery((signal) => guestApi.catalog.product(id as UUID, { signal }), ["product", id], {
    enabled: Boolean(id),
  });

export function useProductVariants(params?: ProductVariantListParams, options: { enabled?: boolean } = {}) {
  const q = useQuery((signal) => guestApi.catalog.variants(params, { signal }), ["variants", params], {
    enabled: options.enabled,
    keepPreviousData: true,
  });
  return { ...q, ...pageInfo(q.data) };
}

// ===========================================================================
// Cart: one store shared by every component (no provider needed)
// ===========================================================================
interface CartState {
  cart: Cart | null;
  /** City used to price delivery. Without one, delivery_fee and total are null. */
  cityId: UUID | undefined;
  loading: boolean;
  /** Number of add / update / remove calls in flight. */
  mutating: number;
  error: ApiError | null;
}

const INITIAL_CART_STATE: CartState = { cart: null, cityId: undefined, loading: false, mutating: 0, error: null };

let cartState: CartState = INITIAL_CART_STATE;
const listeners = new Set<() => void>();
let inflight: AbortController | null = null;

function setCartState(patch: Partial<CartState>) {
  cartState = { ...cartState, ...patch };
  listeners.forEach((l) => l());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
const getSnapshot = () => cartState;
const getServerSnapshot = () => INITIAL_CART_STATE;

/** Fetches the cart. Never throws; failures land in `error`. A newer call cancels an older one. */
async function loadCart(): Promise<void> {
  inflight?.abort();
  const controller = new AbortController();
  inflight = controller;
  setCartState({ loading: true, error: null });
  try {
    const cart = await guestApi.cart.get(cartState.cityId, { signal: controller.signal });
    if (controller.signal.aborted) return;
    setCartState({ cart, loading: false });
  } catch (e) {
    if (controller.signal.aborted || isAbortError(e)) return;
    setCartState({ error: toApiError(e), loading: false });
  }
}

/** Runs a cart write, then re-fetches so totals always come from the backend. Rethrows ApiError. */
async function mutateCart<R>(fn: () => Promise<R>): Promise<R> {
  setCartState({ mutating: cartState.mutating + 1 });
  try {
    const result = await fn();
    await loadCart(); // never throws, so a refresh failure can't mask a successful write
    return result;
  } catch (e) {
    throw toApiError(e);
  } finally {
    setCartState({ mutating: cartState.mutating - 1 });
  }
}

function setCartCity(cityId: UUID | undefined): Promise<void> {
  if (cityId === cartState.cityId) return Promise.resolve();
  setCartState({ cityId });
  return loadCart();
}

/** Use outside React if needed, e.g. cartStore.load() after login-less checkout. */
export const cartStore = { load: loadCart, setCity: setCartCity };

export interface UseCartOptions {
  /** Pass the city chosen at checkout to get delivery_fee and total. Omit it elsewhere (header, cart page). */
  cityId?: UUID;
  /** Fetch on mount if nothing is loaded yet. Default true. */
  autoLoad?: boolean;
}

export function useCart({ cityId, autoLoad = true }: UseCartOptions = {}) {
  const s = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    if (cityId !== undefined && cityId !== cartState.cityId) {
      void setCartCity(cityId);
      return;
    }
    if (autoLoad && !cartState.cart && !cartState.loading) void loadCart();
  }, [cityId, autoLoad]);

  /** Adds a variant. Adding one already in the cart ADDS to its quantity. */
  const add = useCallback(
    (variantId: UUID, quantity = 1) =>
      mutateCart(() => guestApi.cart.add({ product_variant: variantId, quantity })),
    []
  );

  /** SETS a line's quantity (use `add` to increase). Rejects with fieldErrors.quantity, e.g. "only 2 left in stock". */
  const updateQuantity = useCallback(
    (lineId: UUID, quantity: number) => mutateCart(() => guestApi.cart.updateQuantity(lineId, { quantity })),
    []
  );

  const remove = useCallback((lineId: UUID) => mutateCart(() => guestApi.cart.remove(lineId)), []);

  const items: CartLine[] = s.cart?.items ?? EMPTY;
  const issues = useMemo(() => items.flatMap((i) => (i.issue ? [i.issue] : [])), [items]);

  /** The cart line for a variant, if it is in the cart (e.g. to show "2 in cart" on a product page). */
  const lineFor = useCallback(
    (variantId: UUID) => items.find((i) => i.product_variant === variantId),
    [items]
  );

  return {
    cart: s.cart,
    items,
    /** Total units, for the header badge. */
    itemCount: s.cart?.item_count ?? 0,
    itemsTotal: s.cart?.items_total ?? null,
    /** null until a cityId is set. */
    deliveryFee: s.cart?.delivery_fee ?? null,
    total: s.cart?.total ?? null,

    /** Customer-facing problems ("Phone X: only 1 left in stock."). */
    issues,
    hasIssues: issues.length > 0,
    /** Items present, no line problems, nothing in flight. */
    canCheckout: items.length > 0 && issues.length === 0 && s.mutating === 0 && !s.loading,

    loading: s.loading,
    /** First load only: render a skeleton. */
    initialLoading: s.loading && !s.cart,
    mutating: s.mutating > 0,
    error: s.error,

    cityId: s.cityId,
    setCity: setCartCity,
    add,
    updateQuantity,
    remove,
    lineFor,
    refetch: loadCart,
  };
}

// ===========================================================================
// Orders
// ===========================================================================
/**
 * const { place, pending, fieldErrors, cartErrors } = usePlaceOrder();
 * const order = await place({ first_name, last_name, email, phone_number, city, town });
 *
 *  - fieldErrors: per-input messages (phone_number, email, city, ...)
 *  - cartErrors:  stock / availability problems found at checkout ("X just sold out. ...")
 * On success the cart is re-fetched (the backend empties it). On a cart error it is re-fetched
 * too, so each line's `issue` is up to date. Throttled to 10 orders/hour: error.isThrottled.
 */
export function usePlaceOrder() {
  const m = useMutation((input: PlaceOrderInput) => guestApi.orders.place(input));
  const { run } = m;

  const place = useCallback(
    async (input: PlaceOrderInput) => {
      try {
        const res = await run(input);
        void loadCart();
        return res.data;
      } catch (e) {
        if (e instanceof ApiError && "cart" in e.fieldErrors) void loadCart();
        throw e;
      }
    },
    [run]
  );

  const cartErrors = useMemo(() => {
    const data = m.error?.data;
    const cart = data && typeof data === "object" ? (data as Record<string, unknown>).cart : undefined;
    return Array.isArray(cart) ? cart.filter((x): x is string => typeof x === "string") : [];
  }, [m.error]);

  return {
    place,
    /** The order that was just created. */
    order: m.data?.data,
    pending: m.pending,
    error: m.error,
    fieldErrors: m.fieldErrors,
    cartErrors,
    reset: m.reset,
  };
}

/** Orders placed from this browser session. */
export const useOrders = () => useQuery((signal) => guestApi.orders.list({ signal }), "orders");

export const useOrder = (id: UUID | undefined) =>
  useQuery((signal) => guestApi.orders.get(id as UUID, { signal }), ["order", id], { enabled: Boolean(id) });

// ===========================================================================
// Contact form
// ===========================================================================
/** Throttled to 5 per hour: error.isThrottled. */
export function useSubmitInquiry() {
  const m = useMutation((input: InquiryInput) => guestApi.inquiries.submit(input));
  return {
    submit: m.run,
    sent: m.data !== undefined,
    message: m.data?.message,
    pending: m.pending,
    error: m.error,
    fieldErrors: m.fieldErrors,
    reset: m.reset,
  };
}