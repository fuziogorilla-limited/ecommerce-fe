/**
 * types/admin.ts
 * Admin (inventory) API types. They mirror the admin ModelSerializers (fields = "__all__").
 * Admin sees everything, including buying_price, exact stock and inactive items.
 */
import type { DecimalString, ISODateTime, ListParams, UUID } from "./common";

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------
export interface LoginInput {
  email: string;
  password: string;
}

export interface LoginResponse {
  message: string;
  refresh_token: string;
  access_token: string;
}

// ---------------------------------------------------------------------------
// Records (what the API returns)
// ---------------------------------------------------------------------------
interface Timestamps {
  added_on: ISODateTime;
  edited_on: ISODateTime;
}

export interface AdminCategory extends Timestamps {
  id: UUID;
  name: string;
  image: string | null;
  is_active: boolean;
}

export interface AdminBrand extends Timestamps {
  id: UUID;
  name: string;
  promote: boolean;
  is_active: boolean;
}

export interface AdminColor extends Timestamps {
  id: UUID;
  name: string;
}

export interface AdminSize extends Timestamps {
  id: UUID;
  name: string;
}

export interface AdminProductImage extends Timestamps {
  id: UUID;
  image: string | null;
}

export interface AdminProduct extends Timestamps {
  id: UUID;
  brand: UUID;
  category: UUID;
  name: string;
  /** id of a ProductImages row (upload it first via product-image/). */
  image: UUID | null;
  description: string;
  is_active: boolean;
  feature: boolean;
}

export interface AdminProductVariant extends Timestamps {
  id: UUID;
  product: UUID;
  description: string;
  color: UUID | null;
  size: UUID | null;
  /** Your cost. Never shown to guests. */
  buying_price: DecimalString;
  selling_price: DecimalString;
  /** Stock on hand. */
  quantity: number;
  moq: number | null;
  added_transport: number | null;
  is_active: boolean;
  promote: boolean;
  specifications: Record<string, unknown>;
}

export interface AdminCity {
  id: UUID;
  name: string;
  /** Delivery fee. */
  transport: DecimalString;
  added_on: ISODateTime;
  modified_on: ISODateTime;
  is_active: boolean;
}

/** Store configuration. A singleton: create once, then PATCH. */
export interface AdminInfo {
  id: UUID;
  phone_number: string;
  whatsapp_number: string;
  email: string;
  working_hrs: Record<string, unknown>;
  created_on: ISODateTime;
  modified_on: ISODateTime;
}

export interface AdminInquiryType {
  id: UUID;
  name: string;
  created_on: ISODateTime;
  modified_on: ISODateTime;
  is_active: boolean;
}

/** Inquiries are created by guests. Admin reads, archives (is_active=false) or deletes them. */
export interface AdminInquiry {
  id: UUID;
  name: string;
  phone_number: string;
  email: string | null;
  company: string;
  enquiry_type: UUID;
  message: string;
  created_on: ISODateTime;
  modified_on: ISODateTime;
  is_active: boolean;
}

// ---------------------------------------------------------------------------
// Inputs (what you send). Updates are PATCH, so every field is optional there.
// For image uploads pass FormData instead of the plain object.
// ---------------------------------------------------------------------------
export interface CategoryInput {
  name: string;
  image?: File | null;
  is_active?: boolean;
}

export interface BrandInput {
  name: string;
  promote?: boolean;
  is_active?: boolean;
}

export interface ColorInput {
  name: string;
}

export interface SizeInput {
  name: string;
}

export interface ProductImageInput {
  image: File;
}

export interface ProductInput {
  brand: UUID;
  category: UUID;
  name: string;
  description: string;
  image?: UUID | null;
  is_active?: boolean;
  feature?: boolean;
}

export interface ProductVariantInput {
  product: UUID;
  description: string;
  color?: UUID | null;
  size?: UUID | null;
  /** Must be >= 0.01. */
  buying_price: DecimalString | number;
  /** Must be >= 0.01 and >= buying_price. */
  selling_price: DecimalString | number;
  quantity: number;
  moq?: number | null;
  added_transport?: number | null;
  is_active?: boolean;
  promote?: boolean;
  /** Must be a JSON object. */
  specifications: Record<string, unknown>;
}

export interface CityInput {
  name: string;
  transport: DecimalString | number;
  is_active?: boolean;
}

export interface InfoInput {
  phone_number: string;
  whatsapp_number: string;
  email: string;
  /** Must be a JSON object. */
  working_hrs: Record<string, unknown>;
}

export interface InquiryTypeInput {
  name: string;
  is_active?: boolean;
}

/** The admin can only archive / un-archive an inquiry. */
export interface InquiryUpdateInput {
  is_active: boolean;
}

// ---------------------------------------------------------------------------
// List query params (all lists also accept page / page_size / search where supported)
// ---------------------------------------------------------------------------
export interface CategoryAdminParams extends ListParams {
  is_active?: boolean;
}

export interface BrandAdminParams extends ListParams {
  is_active?: boolean;
  promote?: boolean;
}

export type ColorAdminParams = ListParams;
export type SizeAdminParams = ListParams;
export type ProductImageAdminParams = ListParams;

export interface ProductAdminParams extends ListParams {
  brand?: UUID;
  category?: UUID;
  is_active?: boolean;
  feature?: boolean;
}

export interface ProductVariantAdminParams extends ListParams {
  product?: UUID;
  color?: UUID;
  size?: UUID;
  is_active?: boolean;
  promote?: boolean;
}

export interface CityAdminParams extends ListParams {
  is_active?: boolean;
}

export type InfoAdminParams = ListParams;

export interface InquiryTypeAdminParams extends ListParams {
  is_active?: boolean;
}

export interface InquiryAdminParams extends ListParams {
  enquiry_type?: UUID;
  is_active?: boolean;
}

// types/admin.ts
export interface AdminSupplier {
  id: UUID;
  company: string;
  name: string;
  email: string;
  phone_number: string;
  created_at: ISODateTime;
  updated_at: ISODateTime;
}
export interface SupplierInput {
  company: string;
  name: string;
  email: string;
  phone_number: string;
}
export type SupplierAdminParams = ListParams;

export interface ResetPasswordInput { email: string; reset_token: string; new_password: string; }


import type { Order, OrderStatus } from "./guest";

export type AdminOrder = Order;
export interface OrderAdminParams extends ListParams { order_status?: OrderStatus; city?: UUID }
export interface OrderUpdateInput { order_status: OrderStatus }

export interface OverviewPeriod { orders: number; revenue: DecimalString }
export interface AdminOverview {
  generated_at: ISODateTime;
  orders: {
    total: number;
    by_status: Record<string, number>;
    revenue: DecimalString;
    pending_value: DecimalString;
    today: OverviewPeriod;
    last_7_days: OverviewPeriod;
    last_30_days: OverviewPeriod;
    daily: { date: string; orders: number; revenue: DecimalString }[];
    recent: { id: UUID; customer: string; city: string; total_amount: DecimalString; order_status: string; added_on: ISODateTime }[];
  };
  stock: {
    active_products: number; active_variants: number; units: number;
    cost_value: DecimalString; retail_value: DecimalString;
    low_stock: number; out_of_stock: number; low_stock_threshold: number;
    low_stock_items: { id: UUID; product: string; label: string; quantity: number }[];
  };
  inquiries: { open: number; recent: { id: UUID; name: string; enquiry_type: string; message: string; created_on: ISODateTime }[] };
}