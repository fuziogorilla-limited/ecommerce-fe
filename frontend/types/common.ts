/**
 * types/common.ts
 * Primitives and envelopes shared by types/guest.ts and types/admin.ts.
 */

export type UUID = string;

/** ISO 8601 string, e.g. "2026-11-28T09:30:00Z". */
export type ISODateTime = string;

/**
 * Every money value the backend returns is a 2-decimal STRING ("34500.00"), never a float.
 * Do not do arithmetic on it in the UI. Display it, or use it as an opaque value.
 */
export type DecimalString = string;

/** DRF page-number pagination envelope (admin lists, products, product variants). */
export interface Paginated<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface ApiMessage {
  message: string;
}

/** Shape of admin POST / PATCH responses. */
export interface WriteResponse<T> extends ApiMessage {
  data: T;
}

export interface PageParams {
  page?: number;
  /** Backend default 20, max 100. */
  page_size?: number;
}

/** Common list query params understood by the admin list endpoints. */
export interface ListParams extends PageParams {
  search?: string;
}