"use client";

// components/admin/Dashboard.tsx
// Admin shell: sidebar (drawer on mobile), top bar, auth guard.

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useAdminGuard } from "@/hooks/useProducts";

const NAV = [
  { href: "/admin/dashboard/overview", label: "Overview" },
  { href: "/admin/dashboard/inventory", label: "Inventory" },
  { href: "/admin/dashboard/variables", label: "Variables" },
  { href: "/admin/dashboard/orders", label: "Orders" },
  { href: "/admin/dashboard/suppliers", label: "Suppliers" },
  { href: "/admin/dashboard/configurations", label: "Configurations" },
  { href: "/admin/dashboard/settings", label: "Settings" },
];

export default function Dashboard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { ready, logout } = useAdminGuard();
  const [open, setOpen] = useState(false);

  // Don't flash admin pages (or fire admin requests) before the token check finishes.
  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-primary-muted">
        <p className="text-small">Checking your session…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-primary-muted">
      {/* Mobile top bar */}
      <div className="sticky top-0 z-30 flex items-center justify-between bg-secondary px-4 py-3 text-primary lg:hidden">
        <span className="font-heading text-sm font-medium">Fuzio Gorilla Admin</span>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="admin-sidebar"
          onClick={() => setOpen((o) => !o)}
          className="btn-outline-light btn-sm"
        >
          {open ? "Close" : "Menu"}
        </button>
      </div>

      {open && <div aria-hidden onClick={() => setOpen(false)} className="fixed inset-0 z-40 bg-secondary/50 lg:hidden" />}

      <aside
        id="admin-sidebar"
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-secondary text-primary transition-transform duration-200 lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="px-6 py-6">
          <p className="font-heading text-base font-medium">Fuzio Gorilla</p>
          <p className="text-[11px] text-primary/60">Admin dashboard</p>
        </div>

        <nav aria-label="Admin" className="flex-1 space-y-1 overflow-y-auto px-3">
          {NAV.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-lg border-l-2 px-3 py-2.5 text-[13px] transition-colors ${
                  active
                    ? "border-tertiary bg-primary/10 font-medium text-primary"
                    : "border-transparent text-primary/70 hover:bg-primary/5 hover:text-primary"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="space-y-1 border-t border-primary/15 p-3">
          <Link href="/" target="_blank" className="block rounded-lg px-3 py-2.5 text-[13px] text-primary/70 hover:bg-primary/5 hover:text-primary">
            View store
          </Link>
          <button
            type="button"
            onClick={logout}
            className="block w-full rounded-lg px-3 py-2.5 text-left text-[13px] text-primary/70 hover:bg-primary/5 hover:text-primary"
          >
            Sign out
          </button>
        </div>
      </aside>

      <main className="lg:pl-64">
        <div className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">{children}</div>
      </main>
    </div>
  );
}