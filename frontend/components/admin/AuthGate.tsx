"use client";

// components/admin/AuthGate.tsx
// Wrap the dashboard with this. Signed-out visitors are sent to /admin.

import { useAdminGuard } from "@/hooks/useProducts";

export default function AuthGate({ children }: { children: React.ReactNode }) {
  const { ready } = useAdminGuard();

  if (!ready) {
    return <div className="grid min-h-dvh place-items-center bg-primary-muted text-body">Loading…</div>;
  }
  return <>{children}</>;
}