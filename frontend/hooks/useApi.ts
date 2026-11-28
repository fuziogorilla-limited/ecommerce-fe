"use client";

/**
 * hooks/useApi.ts
 * Two small primitives that useAdmin.ts and useGuest.ts are built on:
 *
 *   useQuery     read data: aborts stale requests, exposes loading / error / refetch / setData
 *   useMutation  write data: exposes run / pending / error / fieldErrors, and rethrows so the
 *                caller can `try { await run(x) } catch {}` when it needs to react.
 *
 * Every error leaving these hooks is an ApiError, so components can rely on
 * err.fieldErrors, err.isNotFound, err.isThrottled, etc.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, getErrorMessage } from "@/lib/api";

export const isAbortError = (e: unknown): boolean => e instanceof DOMException && e.name === "AbortError";

/** Anything thrown becomes an ApiError. status -1 marks a non-HTTP, client-side failure. */
export function toApiError(e: unknown): ApiError {
  return e instanceof ApiError ? e : new ApiError(-1, null, getErrorMessage(e));
}

// ---------------------------------------------------------------------------
// useQuery
// ---------------------------------------------------------------------------
export interface QueryOptions {
  /** false = don't fetch (e.g. waiting for an id). Default true. */
  enabled?: boolean;
  /** Keep showing the previous result while a new key loads (good for pagination). Default false. */
  keepPreviousData?: boolean;
}

export interface QueryResult<T> {
  data: T | undefined;
  error: ApiError | null;
  /** True while a request is in flight (including refetches). */
  loading: boolean;
  refetch: () => void;
  /** Patch the cached result locally, e.g. after a successful create/update. */
  setData: (next: T | ((prev: T | undefined) => T)) => void;
}

/**
 * @param fetcher receives an AbortSignal; pass it to the api call.
 * @param key     anything JSON-serialisable. The query re-runs whenever it changes.
 */
export function useQuery<T>(
  fetcher: (signal: AbortSignal) => Promise<T>,
  key: unknown,
  { enabled = true, keepPreviousData = false }: QueryOptions = {}
): QueryResult<T> {
  // Always call the latest fetcher without making it an effect dependency.
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const [state, setState] = useState<{ data: T | undefined; error: ApiError | null; loading: boolean }>({
    data: undefined,
    error: null,
    loading: enabled,
  });
  const [tick, setTick] = useState(0);
  const lastKey = useRef<string | null>(null);
  const serialized = JSON.stringify(key ?? null);

  useEffect(() => {
    if (!enabled) {
      setState((s) => (s.loading ? { ...s, loading: false } : s));
      return;
    }

    const controller = new AbortController();
    const keyChanged = lastKey.current !== serialized;
    lastKey.current = serialized;

    setState((s) => ({
      data: keepPreviousData || !keyChanged ? s.data : undefined,
      error: null,
      loading: true,
    }));

    fetcherRef.current(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setState({ data, error: null, loading: false });
      },
      (err) => {
        if (controller.signal.aborted || isAbortError(err)) return;
        setState((s) => ({ ...s, error: toApiError(err), loading: false }));
      }
    );

    return () => controller.abort();
  }, [enabled, serialized, tick, keepPreviousData]);

  const refetch = useCallback(() => setTick((t) => t + 1), []);

  const setData = useCallback((next: T | ((prev: T | undefined) => T)) => {
    setState((s) => ({
      ...s,
      data: typeof next === "function" ? (next as (prev: T | undefined) => T)(s.data) : next,
    }));
  }, []);

  return { data: state.data, error: state.error, loading: state.loading, refetch, setData };
}

// ---------------------------------------------------------------------------
// useMutation
// ---------------------------------------------------------------------------
export interface MutationResult<I, O> {
  /** Runs the mutation. Resolves with the result, or rejects with an ApiError (also stored in `error`). */
  run: (input: I) => Promise<O>;
  reset: () => void;
  pending: boolean;
  error: ApiError | null;
  data: O | undefined;
  /** First message per field, ready for form inputs. {} when there is none. */
  fieldErrors: Record<string, string>;
}

export function useMutation<I, O>(fn: (input: I) => Promise<O>): MutationResult<I, O> {
  const fnRef = useRef(fn);
  fnRef.current = fn;

  const [state, setState] = useState<{ pending: boolean; error: ApiError | null; data: O | undefined }>({
    pending: false,
    error: null,
    data: undefined,
  });

  const run = useCallback(async (input: I) => {
    setState((s) => ({ ...s, pending: true, error: null }));
    try {
      const data = await fnRef.current(input);
      setState({ pending: false, error: null, data });
      return data;
    } catch (e) {
      const error = toApiError(e);
      setState((s) => ({ ...s, pending: false, error }));
      throw error;
    }
  }, []);

  const reset = useCallback(() => setState({ pending: false, error: null, data: undefined }), []);

  return { run, reset, ...state, fieldErrors: state.error?.fieldErrors ?? {} };
}

// ---------------------------------------------------------------------------
// Small utility
// ---------------------------------------------------------------------------
/** Use on search boxes so you don't send a request per keystroke. */
export function useDebouncedValue<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}