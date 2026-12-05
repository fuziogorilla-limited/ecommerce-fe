import type { NextConfig } from "next";

const API_URL = process.env.NEXT_PUBLIC_API_BASE_URL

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
      { source: "/api/:path*/", destination: `${API_URL}/:path*/` },
      { source: "/api/:path*", destination: `${API_URL}/:path*` },
    ];
  },
};

export default nextConfig;