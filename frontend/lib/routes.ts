// lib/routes.ts

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

if (!API_BASE_URL) {
  throw new Error("NEXT_PUBLIC_API_URL is not defined in your .env file");
}

// Authentication endpoints
const AUTH = {
  LOGIN: `${API_BASE_URL}/auth/login/`,

  ADMIN: `${API_BASE_URL}/auth/admin/`,
  ADMIN_DETAIL: (id: string) => `${API_BASE_URL}/auth/admin/${id}/`,

  SUPPLIER: `${API_BASE_URL}/auth/supplier/`,
  SUPPLIER_DETAIL: (id: string) => `${API_BASE_URL}/auth/supplier/${id}/`,
  
  FORGOT_PASSWORD: `${API_BASE_URL}/auth/forgot-password/`,
  VERIFY_OTP: `${API_BASE_URL}/auth/verify-otp/`,
  RESET_PASSWORD: `${API_BASE_URL}/auth/reset-password/`,
};


// Guest endpoints
const GUEST = {
  CART: `${API_BASE_URL}/guest/cart/`,
  CART_DETAIL: (id: string) => `${API_BASE_URL}/guest/cart/${id}/`,

  CATEGORIES: `${API_BASE_URL}/guest/categories/`,
  INFO: `${API_BASE_URL}/guest/info/`,
  PRODUCTS: `${API_BASE_URL}/guest/products/`,
  BRANDS: `${API_BASE_URL}/guest/brands/`,
  CITY: `${API_BASE_URL}/guest/city/`,
  INQUIRY: `${API_BASE_URL}/guest/inquiry/`,
  PRODUCT_VARIANTS: `${API_BASE_URL}/guest/product-variants/`,
};

// Inventory / Admin endpoints
const INVENTORY = {
  CATEGORY: `${API_BASE_URL}/inventory/category/`,
  CATEGORY_DETAIL: (id: string) => `${API_BASE_URL}/inventory/category/${id}/`,

  BRAND: `${API_BASE_URL}/inventory/brand/`,
  BRAND_DETAIL: (id: string) => `${API_BASE_URL}/inventory/brand/${id}/`,

  COLOR: `${API_BASE_URL}/inventory/color/`,
  COLOR_DETAIL: (id: string) => `${API_BASE_URL}/inventory/color/${id}/`,

  SIZE: `${API_BASE_URL}/inventory/size/`,
  SIZE_DETAIL: (id: string) => `${API_BASE_URL}/inventory/size/${id}/`,

  PRODUCT: `${API_BASE_URL}/inventory/product/`,
  PRODUCT_DETAIL: (id: string) => `${API_BASE_URL}/inventory/product/${id}/`,

  PRODUCT_IMAGE: `${API_BASE_URL}/inventory/product-image/`,
  PRODUCT_IMAGE_DETAIL: (id: string) => `${API_BASE_URL}/inventory/product-image/${id}/`,

  PRODUCT_VARIANT: `${API_BASE_URL}/inventory/product-variant/`,
  PRODUCT_VARIANT_DETAIL: (id: string) => `${API_BASE_URL}/inventory/product-variant/${id}/`,

  CITY: `${API_BASE_URL}/inventory/city/`,
  CITY_DETAIL: (id: string) => `${API_BASE_URL}/inventory/city/${id}/`,

  INQUIRY: `${API_BASE_URL}/inventory/inquiry/`,
  INQUIRY_DETAIL: (id: string) => `${API_BASE_URL}/inventory/inquiry/${id}/`,

  INFO: `${API_BASE_URL}/inventory/info/`,
  INFO_DETAIL: (id: string) => `${API_BASE_URL}/inventory/info/${id}/`,
};

const API_ROUTES = {
  AUTH,
  GUEST,
  INVENTORY,
};

export default API_ROUTES;
