import type { NextConfig } from "next";

// Server-only: the real Django origin. Never use NEXT_PUBLIC_API_BASE_URL here,
// that one is just "/api" for the browser and would make the rewrite loop to itself.
const DJANGO_ORIGIN = (process.env.API_URL ?? "").replace(/\/+$/, "");

if (!DJANGO_ORIGIN) {
  throw new Error("API_URL is not set. Add API_URL=https://your-django-host to frontend/.env");
}

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,

  // Tailwind runs through Turbopack (this is what processes @theme / @utility / @apply).
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },

  // Django needs the trailing slash; don't let Next redirect it away.
  skipTrailingSlashRedirect: true,

  // Same-origin proxy: the browser calls /api/..., Next forwards to Django,
  // so the guest session cookie (cart, orders, payments) is first-party.
  async rewrites() {
    return [
      { source: "/api/:path*/", destination: `${DJANGO_ORIGIN}/:path*/` },
      { source: "/api/:path*", destination: `${DJANGO_ORIGIN}/:path*` },
    ];
  },

  // Product/category images come back as absolute Django URLs. Allow them in next/image.
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "ecommerce-be-59hp.onrender.com" },
      { protocol: "https", hostname: "api.fuziogorilla.co.ke" },
    ],
  },
};

export default nextConfig;