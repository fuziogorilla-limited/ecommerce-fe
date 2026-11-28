"use client";

/**
 * hooks/useAdmin.ts   (replaces hooks/useProducts.ts)
 * Hooks for the admin dashboard, aligned with AdminAbstractBaseAPIView on the backend.
 *
 *   useAdminAuth()                  login / logout / session state
 *   useAdminList(resource, params)  ONE server page with filters (tables, inquiries, large lists)
 *   useAdminCrud(resource)          ALL rows + create / update / remove (small lists, dropdowns)
 *   useAdminItem(resource, id)      a single record
 *   useAdminInfo()                  the singleton store-info record
 *
 * `resource` is any entry of adminApi: adminApi.product, adminApi.brand, ...
 */
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { adminApi, authApi, setUnauthorizedHandler } from "@/lib/api";
import { toApiError, useMutation, useQuery } from "@/hooks/useApi";
import type { Paginated, ListParams, UUID, WriteResponse } from "@/types/common";
import type { AdminInfo, InfoInput, LoginInput, LoginResponse } from "@/types/admin";

type Opts = { signal?: AbortSignal };
const EMPTY: never[] = [];

// ===========================================================================
// Auth
// ===========================================================================
/**
 * Mount this ONCE (admin layout). It registers the global "session expired" handler.
 * `ready` is false until the browser has been checked, so render a spinner (not the
 * login form) until it flips, otherwise logged-in admins see a flash of the login page.
 */
export function useAdminAuth(options: { onUnauthorized?: () => void } = {}) {
  const [ready, setReady] = useState(false);
  const [isAuthenticated, setAuthenticated] = useState(false);

  const onUnauthorized = useRef(options.onUnauthorized);
  onUnauthorized.current = options.onUnauthorized;

  useEffect(() => {
    const sync = () => setAuthenticated(authApi.isAuthenticated());
    sync();
    setReady(true);
    window.addEventListener("storage", sync); // logout / login in another tab
    return () => window.removeEventListener("storage", sync);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setAuthenticated(false);
      onUnauthorized.current?.();
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  const loginMutation = useMutation<LoginInput, LoginResponse>((input) => authApi.login(input));
  const { run: runLogin, reset } = loginMutation;

  const login = useCallback(
    async (input: LoginInput) => {
      const res = await runLogin(input);
      setAuthenticated(true);
      return res;
    },
    [runLogin]
  );

  const logout = useCallback(() => {
    authApi.logout();
    setAuthenticated(false);
    reset();
  }, [reset]);

  return {
    ready,
    isAuthenticated,
    login,
    logout,
    /** Login request in flight. */
    pending: loginMutation.pending,
    /** e.g. 400 "Invalid credentials", 429 when throttled. */
    error: loginMutation.error,
    fieldErrors: loginMutation.fieldErrors,
  };
}

// ===========================================================================
// One page of a list (server-side paging + filters)
// ===========================================================================
export interface AdminListResource<T, P extends ListParams> {
  list: (params?: P, opts?: Opts) => Promise<Paginated<T>>;
}

/**
 * const q = useAdminList(adminApi.inquiry, { page, search: useDebouncedValue(text), is_active: true });
 * Previous rows stay visible while the next page loads.
 */
export function useAdminList<T, P extends ListParams>(
  resource: AdminListResource<T, P>,
  params?: P,
  options: { enabled?: boolean } = {}
) {
  const q = useQuery((signal) => resource.list(params, { signal }), params ?? {}, {
    enabled: options.enabled,
    keepPreviousData: true,
  });

  const count = q.data?.count ?? 0;
  const pageSize = params?.page_size ?? 20; // backend default
  return {
    items: q.data?.results ?? (EMPTY as T[]),
    count,
    page: params?.page ?? 1,
    pageCount: Math.max(1, Math.ceil(count / pageSize)),
    hasNext: Boolean(q.data?.next),
    hasPrev: Boolean(q.data?.previous),
    loading: q.loading,
    error: q.error,
    refetch: q.refetch,
  };
}

// ===========================================================================
// One record
// ===========================================================================
export function useAdminItem<T>(resource: { get: (id: UUID, opts?: Opts) => Promise<T> }, id: UUID | undefined) {
  return useQuery((signal) => resource.get(id as UUID, { signal }), ["item", id], { enabled: Boolean(id) });
}

// ===========================================================================
// Full CRUD over the whole list
// ===========================================================================
/**
 * Methods are optional because the backend restricts some resources:
 *   inquiry  -> no create      info -> no remove
 */
export interface AdminCrudResource<T, C, U> {
  list: (params?: ListParams, opts?: Opts) => Promise<Paginated<T>>;
  create?: (input: C | FormData, opts?: Opts) => Promise<WriteResponse<T>>;
  update?: (id: UUID, input: U | FormData, opts?: Opts) => Promise<WriteResponse<T>>;
  remove?: (id: UUID, opts?: Opts) => Promise<unknown>;
}

export interface CrudOptions {
  /** File fields. Sent as multipart only when a File is present; an unchanged URL string is dropped. */
  fileFields?: string[];
  /** Fields where an empty form value ("") must be sent as null (optional FKs / numbers). */
  nullableFields?: string[];
}

export interface AdminCrud<T, C, U = Partial<C>> {
  items: T[];
  /** Fetching (initial load or reload). */
  loading: boolean;
  /** A create / update / remove is in flight. */
  saving: boolean;
  /** Load error message, or null. Mutation errors are thrown to the caller as ApiError. */
  error: string | null;
  reload: () => void;
  create: (payload: C) => Promise<T>;
  update: (id: UUID, payload: U) => Promise<T>;
  /** Rejects with an ApiError; a 409 (isConflict) means "in use, deactivate it instead". */
  remove: (id: UUID) => Promise<void>;
}

const MAX_PAGE_SIZE = 100; // AdminPagination.max_page_size
const MAX_PAGES = 200; // safety valve against a runaway `next` chain

async function fetchAll<T>(list: AdminCrudResource<T, never, never>["list"], signal: AbortSignal): Promise<T[]> {
  const out: T[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const res = await list({ page, page_size: MAX_PAGE_SIZE }, { signal });
    out.push(...res.results);
    if (!res.next) break;
  }
  return out;
}

function toBody(payload: object, { fileFields = [], nullableFields = [] }: CrudOptions): object | FormData {
  const data: Record<string, unknown> = { ...(payload as Record<string, unknown>) };

  for (const key of nullableFields) if (data[key] === "") data[key] = null;
  for (const key of fileFields) if (!(data[key] instanceof File)) delete data[key];

  if (!fileFields.some((k) => data[k] instanceof File)) return data;

  const form = new FormData();
  for (const [key, value] of Object.entries(data)) {
    if (value === undefined || value === null) continue;
    if (value instanceof File) form.append(key, value);
    else if (typeof value === "object") form.append(key, JSON.stringify(value));
    else form.append(key, String(value));
  }
  return form;
}

/**
 * const brands = useAdminCrud<AdminBrand, BrandInput>(adminApi.brand);
 * const products = useAdminCrud<AdminProduct, ProductInput>(adminApi.product, { nullableFields: ["image"] });
 * const inquiries = useAdminCrud<AdminInquiry, never, InquiryUpdateInput>(adminApi.inquiry);
 *
 * Loads every page (100 per request) so dropdowns and counts are complete. For big tables
 * (inquiries, later orders) use useAdminList with server-side paging instead.
 * `resource` must be a stable module-level object such as adminApi.product.
 */
export function useAdminCrud<T extends { id: UUID }, C extends object = never, U extends object = Partial<C>>(
  resource: AdminCrudResource<T, C, U>,
  options: CrudOptions = {}
): AdminCrud<T, C, U> {
  const latest = useRef({ resource, options });
  latest.current = { resource, options };

  const q = useQuery((signal) => fetchAll<T>(latest.current.resource.list, signal), "all");
  const { setData } = q;

  const [pendingCount, setPendingCount] = useState(0);

  const track = useCallback(async <R>(fn: () => Promise<R>): Promise<R> => {
    setPendingCount((n) => n + 1);
    try {
      return await fn();
    } catch (e) {
      throw toApiError(e);
    } finally {
      setPendingCount((n) => n - 1);
    }
  }, []);

  const create = useCallback(
    (payload: C) =>
      track(async () => {
        const { resource: r, options: o } = latest.current;
        if (!r.create) throw new Error("This resource cannot be created from the dashboard.");
        const res = await r.create(toBody(payload, o) as C | FormData);
        setData((prev) => [res.data, ...(prev ?? [])]); // lists are ordered newest first
        return res.data;
      }),
    [track, setData]
  );

  const update = useCallback(
    (id: UUID, payload: U) =>
      track(async () => {
        const { resource: r, options: o } = latest.current;
        if (!r.update) throw new Error("This resource cannot be edited from the dashboard.");
        const res = await r.update(id, toBody(payload, o) as U | FormData);
        setData((prev) => (prev ?? []).map((i) => (i.id === id ? res.data : i)));
        return res.data;
      }),
    [track, setData]
  );

  const remove = useCallback(
    (id: UUID) =>
      track(async () => {
        const { resource: r } = latest.current;
        if (!r.remove) throw new Error("This resource cannot be deleted.");
        await r.remove(id);
        setData((prev) => (prev ?? []).filter((i) => i.id !== id));
      }),
    [track, setData]
  );

  return {
    items: q.data ?? (EMPTY as T[]),
    loading: q.loading,
    saving: pendingCount > 0,
    error: q.error?.message ?? null,
    reload: q.refetch,
    create,
    update,
    remove,
  };
}

// ===========================================================================
// Store info (singleton)
// ===========================================================================
/**
 * The backend allows exactly one Info row: POST once, then PATCH.
 * `save` does the right one, so the form never needs to know which.
 */
export function useAdminInfo() {
  const crud = useAdminCrud<AdminInfo, InfoInput>(adminApi.info);
  const info = crud.items[0] ?? null;
  const { create, update } = crud;

  const save = useCallback(
    (payload: InfoInput | Partial<InfoInput>) => (info ? update(info.id, payload) : create(payload as InfoInput)),
    [info, create, update]
  );

  return {
    info,
    loading: crud.loading,
    saving: crud.saving,
    error: crud.error,
    reload: crud.reload,
    save,
  };
}

// ===========================================================================
// Password reset / change: email -> one-time code -> new password
// ===========================================================================
export const OTP_LENGTH = 6;
export const OTP_RESEND_SECONDS = 60;
export type PasswordResetStep = "email" | "otp" | "reset" | "done";

/**
 * Drives the 3-step flow used by Settings (and the login screen's "Forgot password").
 * Needs the auth/password/* endpoints (see backend/authentication/password_reset.py).
 * Form handlers accept the submit event or nothing, so `sendCode()` also works for "Resend".
 */
export function usePasswordReset(initialEmail = "") {
  const [step, setStep] = useState<PasswordResetStep>("email");
  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [resetToken, setResetToken] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  /** Runs one step: toggles `busy`, converts any thrown error into the `error` message. */
  const attempt = useCallback(async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(toApiError(e).message);
    } finally {
      setBusy(false);
    }
  }, []);

  const sendCode = useCallback(
    async (e?: FormEvent) => {
      e?.preventDefault();
      if (!email.trim()) return setError("Enter your email.");
      await attempt(async () => {
        await authApi.requestPasswordOtp(email.trim());
        setOtp("");
        setStep("otp");
        setCooldown(OTP_RESEND_SECONDS);
      });
    },
    [email, attempt]
  );

  const verifyCode = useCallback(
    async (e?: FormEvent) => {
      e?.preventDefault();
      if (otp.length !== OTP_LENGTH) return setError(`Enter the ${OTP_LENGTH}-digit code.`);
      await attempt(async () => {
        const res = await authApi.verifyPasswordOtp(email.trim(), otp);
        setResetToken(res.reset_token);
        setStep("reset");
      });
    },
    [email, otp, attempt]
  );

  const savePassword = useCallback(
    async (e?: FormEvent) => {
      e?.preventDefault();
      if (newPassword.length < 8) return setError("Use at least 8 characters.");
      if (newPassword !== confirmPassword) return setError("The two passwords don't match.");
      if (!resetToken) {
        setStep("email");
        return setError("Your session expired. Request a new code.");
      }
      await attempt(async () => {
        await authApi.resetPassword({ email: email.trim(), reset_token: resetToken, new_password: newPassword });
        setNewPassword("");
        setConfirmPassword("");
        setResetToken(null);
        setStep("done");
      });
    },
    [email, newPassword, confirmPassword, resetToken, attempt]
  );

  /** Back to the first step with everything cleared. */
  const restart = useCallback(() => {
    setStep("email");
    setOtp("");
    setNewPassword("");
    setConfirmPassword("");
    setResetToken(null);
    setCooldown(0);
    setError(null);
  }, []);

  /** "Use a different email" without clearing what was typed. */
  const backToEmail = useCallback(() => {
    setStep("email");
    setOtp("");
    setError(null);
  }, []);

  return {
    step, email, setEmail, otp, setOtp, newPassword, setNewPassword, confirmPassword, setConfirmPassword,
    cooldown, busy, error,
    sendCode, verifyCode, savePassword, restart, backToEmail,
  };
}