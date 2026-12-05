/**
 * types/guest.ts
 * Storefront (guest) API types. They mirror guest/serializers.py exactly.
 * The guest API never returns buying prices, exact stock, inactive items or timestamps.
 */
import type { DecimalString, ISODateTime, ListParams, PageParams, UUID } from "./common";

// ---------------------------------------------------------------------------
// Catalog
// ---------------------------------------------------------------------------
export interface GuestCategory {
  id: UUID;
  name: string;
  image: string | null;
}

export interface GuestBrand {
  id: UUID;
  name: string;
  promote: boolean;
}

export interface GuestCity {
  id: UUID;
  name: string;
  /** Delivery fee for this city. */
  transport: DecimalString;
}

export interface GuestInquiryType {
  id: UUID;
  name: string;
}

/** `GET info/` returns `{}` until the admin has created the store info. */
export interface GuestStoreInfo {
  phone_number: string;
  whatsapp_number: string;
  email: string;
  working_hrs: Record<string, unknown>;
}

export interface GuestProductVariant {
  id: UUID;
  product: UUID;
  description: string;
  color: UUID | null;
  color_name: string | null;
  size: UUID | null;
  size_name: string | null;
  selling_price: DecimalString;
  /** Extra per-unit transport charge (integer, KES). */
  added_transport: number | null;
  /** selling_price + added_transport: what the customer pays per unit. Computed by the backend. */
  final_unit_price: DecimalString;
  /** Minimum order quantity for this variant. */
  moq: number | null;
  promote: boolean;
  specifications: Record<string, unknown>;
  /** Exact stock is private; only this flag is exposed. */
  in_stock: boolean;
}

/** One card in `GET products/`. */
export interface GuestProduct {
  id: UUID;
  name: string;
  description: string;
  brand: UUID;
  brand_name: string;
  category: UUID;
  category_name: string;
  image: string | null;
  feature: boolean;
  /** Lowest active variant price. Computed by the backend ("From KES …"). */
  min_price: DecimalString;
}

/** `GET products/<id>/` */
export interface GuestProductDetail extends GuestProduct {
  variants: GuestProductVariant[];
}

export type ProductOrdering =
  | "min_price"
  | "-min_price"
  | "name"
  | "-name"
  | "added_on"
  | "-added_on";

export interface ProductListParams extends ListParams {
  brand?: UUID;
  category?: UUID;
  feature?: boolean;
  ordering?: ProductOrdering;
}

export interface ProductVariantListParams extends ListParams {
  product?: UUID;
  color?: UUID;
  size?: UUID;
  promote?: boolean;
}

export interface CategoryListParams {
  search?: string;
}

export interface BrandListParams {
  promote?: boolean;
}

// ---------------------------------------------------------------------------
// Cart
// ---------------------------------------------------------------------------
export interface AddToCartInput {
  product_variant: UUID;
  /** Defaults to 1 on the backend. Adding an existing variant merges into its line. */
  quantity?: number;
}

export interface UpdateCartLineInput {
  quantity: number;
}

/** Raw cart row returned inside the write responses (POST / PATCH). */
export interface CartItemRecord {
  id: UUID;
  cart: UUID;
  product_variant: UUID;
  quantity: number;
  created_on: ISODateTime;
  modified_on: ISODateTime;
}

/** One rendered cart line in `GET cart/`. */
export interface CartLine {
  id: UUID;
  quantity: number;
  product_variant: UUID;
  product_name: string;
  product_image: string | null;
  variant: GuestProductVariant;
  line_total: DecimalString;
  /**
   * Customer-facing problem with this line, or null.
   * e.g. "Phone X: only 1 left in stock." Show it and block checkout while any line has one.
   */
  issue: string | null;
}

/** `GET cart/` and `GET cart/?city=<id>` */
export interface Cart {
  items: CartLine[];
  /** Total units across all lines. */
  item_count: number;
  items_total: DecimalString;
  /** null unless a `city` was passed. */
  delivery_fee: DecimalString | null;
  /** items_total + delivery_fee. null unless a `city` was passed. */
  total: DecimalString | null;
}

// ---------------------------------------------------------------------------
// Orders
// ---------------------------------------------------------------------------
export type OrderStatus = "pending" | "paid" | "shipped" | "delivered" | "cancelled";

/** What the customer submits. Prices, totals and status are decided by the backend. */
export interface PlaceOrderInput {
  first_name: string;
  last_name: string;
  email: string;
  /** Spaces / dashes are accepted; 9-15 digits, optional leading "+". */
  phone_number: string;
  city: UUID;
  town: string;
}

export interface OrderItem {
  id: UUID;
  product_name: string;
  /** e.g. "128GB / Black / L" */
  variant_label: string;
  quantity: number;
  unit_price: DecimalString;
  unit_transport: DecimalString;
  /** (unit_price + unit_transport) * quantity */
  subtotal: DecimalString;
}

export interface Order {
  id: UUID;
  first_name: string;
  last_name: string;
  email: string;
  phone_number: string;
  city: UUID;
  city_name: string;
  town: string;
  products_total: DecimalString;
  delivery_fee: DecimalString;
  total_amount: DecimalString;
  order_status: OrderStatus;
  items: OrderItem[];
  added_on: ISODateTime;
}

// ---------------------------------------------------------------------------
// Payments (M-Pesa STK Push). Mirrors payments/serializers.py.
// ---------------------------------------------------------------------------
export type PaymentStatus = "pending" | "successful" | "failed";

export interface InitiatePaymentInput {
  order_id: UUID;
}

/** 202 from `POST payments/initiate/`. The customer now has a PIN prompt on their phone. */
export interface InitiatePaymentResponse {
  message: string;
  payment_id: UUID;
  checkout_request_id: string | null;
  status: PaymentStatus;
}

/** 409 body from `POST payments/initiate/` when an attempt for this order is already pending. */
export interface PaymentConflict {
  message: string;
  payment_id: UUID;
  status: PaymentStatus;
}

/** `GET payments/status/<id>/` */
export interface Payment {
  id: UUID;
  order_id: UUID;
  amount: DecimalString;
  /** Normalised, e.g. "254712345678". */
  phone_number: string;
  checkout_request_id: string | null;
  /** Set only when status is "successful". */
  mpesa_receipt_number: string | null;
  status: PaymentStatus;
  /** Safaricom's reason on failure, e.g. "Request cancelled by user". */
  result_description: string;
  created_on: ISODateTime;
  modified_on: ISODateTime;
}

// ---------------------------------------------------------------------------
// Inquiries (contact form)
// ---------------------------------------------------------------------------
export interface InquiryInput {
  name: string;
  phone_number: string;
  email?: string | null;
  company?: string;
  /** Must be an active inquiry type id from `GET inquiry-types/`. */
  enquiry_type: UUID;
  message: string;
}

// Re-exported for convenience in storefront code.
export type { PageParams };