// types/products.ts
// Central types for the whole app. They mirror the Django models/serializers.

/* ----------------------------- Shared ----------------------------- */

export type UUID = string;
// DRF serializes DecimalField as a string by default (e.g. "1200.00")
export type DecimalString = string;
export type ISODate = string;

interface Timestamps {
  added_on: ISODate;
  edited_on: ISODate;
}

export interface ApiMessage<T = unknown> {
  message: string;
  data?: T;
}

export interface ApiErrorBody {
  message?: string;
  detail?: string;
  [field: string]: unknown; // DRF field errors, e.g. { email: ["..."] }
}

export interface Paginated<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

/* ------------------------------ Auth ------------------------------ */

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponse {
  message: string;
  refresh_token: string;
  access_token: string;
}

export interface User {
  id: UUID;
  email: string;
  first_name: string;
  last_name: string;
  phone_number: string | null;
  is_active: boolean;
  is_staff: boolean;
  date_joined: ISODate;
}

export type UserPayload = Partial<Omit<User, "id" | "date_joined">> & {
  email: string;
  password?: string;
};

export interface Supplier {
  id: UUID;
  company: string;
  name: string;
  email: string;
  phone_number: string;
  created_at: ISODate;
  updated_at: ISODate;
}

export type SupplierPayload = Omit<Supplier, "id" | "created_at" | "updated_at">;

/* ---------------------------- Inventory ---------------------------- */

export interface Category extends Timestamps {
  id: UUID;
  name: string;
  image: string | null;
  is_active: boolean;
}
export type CategoryPayload = { name: string; image?: File | null; is_active?: boolean };

export interface Brand extends Timestamps {
  id: UUID;
  name: string;
  promote: boolean;
  is_active: boolean;
}
export type BrandPayload = { name: string; promote?: boolean; is_active?: boolean };

export interface Color extends Timestamps {
  id: UUID;
  name: string;
}
export type ColorPayload = { name: string };

export interface Size extends Timestamps {
  id: UUID;
  name: string;
}
export type SizePayload = { name: string };

export interface ProductImage extends Timestamps {
  id: UUID;
  image: string | null;
}
export type ProductImagePayload = { image: File | null };

export interface Product extends Timestamps {
  id: UUID;
  name: string;
  image: UUID | ProductImage | null; // depends on how the serializer nests it
  description: string;
  category?: UUID | Category | null;
  is_active: boolean;
  feature: boolean;
}
export type ProductPayload = {
  name: string;
  description: string;
  image?: UUID | null;
  brand?: UUID | null;
  category?: UUID | Category | null;
  is_active?: boolean;
  feature?: boolean;
};

export type Specifications = Record<string, string | number | boolean>;

export interface ProductVariant extends Timestamps {
  id: UUID;
  description: string;
  product: UUID | Product;
  color: UUID | Color | null;
  size: UUID | Size | null;
  buying_price: DecimalString;
  selling_price: DecimalString;
  quantity: number;
  is_active: boolean;
  promote: boolean;
  specifications: Specifications;
}
export type ProductVariantPayload = {
  description: string;
  product: UUID;
  color?: UUID | null;
  size?: UUID | null;
  buying_price: DecimalString | number;
  selling_price: DecimalString | number;
  quantity?: number;
  is_active?: boolean;
  promote?: boolean;
  specifications: Specifications;
};

export interface City {
  id: UUID;
  name: string;
  transport: DecimalString;
  added_on: ISODate;
  modified_on: ISODate;
  is_active: boolean;
}
export type CityPayload = { name: string; transport: DecimalString | number; is_active?: boolean };

/* ------------------------ Configurations --------------------------- */

export type WorkingDay =
  | "monday" | "tuesday" | "wednesday" | "thursday"
  | "friday" | "saturday" | "sunday";

export interface WorkingHour {
  open: string;  // "08:00"
  close: string; // "18:00"
  closed?: boolean;
}
// Flexible: { monday: { open, close } } or { "Monday – Friday": "8:00 AM – 5:00 PM" }
export type WorkingHours = Record<string, string | WorkingHour>;

export interface Info {
  id: UUID;
  phone_number: string;
  whatsapp_number: string;
  email: string;
  working_hrs: WorkingHours;
  created_on: ISODate;
  modified_on: ISODate;
}
export type InfoPayload = Omit<Info, "id" | "created_on" | "modified_on">;

export interface Inquiry {
  id: UUID;
  name: string;
  phone_number: string;
  email: string;
  company: string;
  enquiry_type: string;
  message: string;
  created_on: ISODate;
  modified_on: ISODate;
  is_active: boolean;
}
// NOTE: the Django Inquiries model must have these fields too (see chat notes).
export type InquiryPayload = {
  name: string;
  phone_number: string;
  email: string;
  company?: string;
  enquiry_type: string;
  message: string;
  is_active?: boolean;
};

/* ------------------------------ Guest ------------------------------ */

export interface CartItem {
  id: UUID;
  cart: UUID;
  product_variant: UUID | ProductVariant;
  quantity: number;
  created_on: ISODate;
  modified_on: ISODate;
}
export type CartItemPayload = { product_variant: UUID; quantity?: number };

export interface Order {
  id: UUID;
  first_name: string;
  last_name: string;
  email: string;
  phone_number: string;
  town: string;
}
export type OrderPayload = Omit<Order, "id">;

/* --------------------------- UI view models ------------------------- */

// A product enriched with data derived from its variants (for cards/lists)
export interface ProductCard extends Product {
  image_url: string | null;
  min_price: number | null; // lowest active variant selling price
  variants: ProductVariant[];
}

// types/products.ts — two small edits

// 1) In `interface Product`, add the brand relation:
export interface Product extends Timestamps {
  id: UUID;
  name: string;
  image: UUID | ProductImage | null;
  brand?: UUID | Brand | null; // <-- NEW (the filter depends on the API returning this)
  description: string;
  is_active: boolean;
  feature: boolean;
}

