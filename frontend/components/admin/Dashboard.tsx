"use client";

// components/admin/Dashboard.tsx
// Owns the admin session: mounts useAdminAuth ONCE (registers the global "session expired"
// handler), guards every /admin/dashboard/* page, and renders the sidebar + top bar shell.
//
// `children` is ALWAYS rendered (never early-returned away) so Next can validate each page
// segment. It is hidden with the `hidden` attribute until the session is confirmed.

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useAdminAuth } from "@/hooks/useAdmin";

const LOGIN_PATH = "/admin";
const BASE = "/admin/dashboard";

const NAV = [
  { href: `${BASE}/overview`, label: "Overview" },
  { href: `${BASE}/inventory`, label: "Inventory" },
  { href: `${BASE}/orders`, label: "Orders" },
  { href: `${BASE}/suppliers`, label: "Suppliers" },
  { href: `${BASE}/variables`, label: "Variables" },
  { href: `${BASE}/configurations`, label: "Configurations" },
  { href: `${BASE}/settings`, label: "Settings" },
] as const;

export default function Dashboard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  const { ready, isAuthenticated, logout } = useAdminAuth({
    // Fired when a request is still 401 after a token refresh attempt.
    onUnauthorized: () => router.replace(LOGIN_PATH),
  });

  const allowed = ready && isAuthenticated;

  // Not signed in (or signed out in another tab) -> back to the login page.
  useEffect(() => {
    if (ready && !isAuthenticated) router.replace(LOGIN_PATH);
  }, [ready, isAuthenticated, router]);

  // Close the mobile menu after navigating.
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  const handleLogout = () => {
    logout();
    router.replace(LOGIN_PATH);
  };

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const current = NAV.find((n) => isActive(n.href))?.label ?? "Dashboard";

  const sidebar = (
    <nav aria-label="Admin" className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-5 py-5">
        <span className="icon-box font-heading font-bold">FG</span>
        <span className="font-heading text-lg">Fuzio Gorilla</span>
      </div>

      <ul className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
        {NAV.map((item) => {
          const active = isActive(item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`block rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-secondary text-primary"
                    : "text-secondary/80 hover:bg-primary-muted hover:text-secondary"
                }`}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="border-t border-black/10 p-3">
        <button
          type="button"
          onClick={handleLogout}
          className="w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-red-700 transition-colors hover:bg-red-50"
        >
          Sign out
        </button>
      </div>
    </nav>
  );

  return (
    <>
      <div className="min-h-dvh bg-primary-muted lg:grid lg:grid-cols-[16rem_1fr]">
        {/* Desktop sidebar */}
        <aside className="sticky top-0 hidden h-dvh border-r border-black/10 bg-white lg:block">
          {sidebar}
        </aside>

        {/* Mobile drawer */}
        {menuOpen && (
          <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true">
            <button
              type="button"
              aria-label="Close menu"
              className="absolute inset-0 bg-black/40"
              onClick={() => setMenuOpen(false)}
            />
            <aside className="absolute inset-y-0 left-0 w-64 bg-white shadow-xl">{sidebar}</aside>
          </div>
        )}

        <div className="flex min-w-0 flex-col">
          {/* Top bar */}
          <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-black/10 bg-white px-4 py-3 sm:px-6">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="rounded-lg border border-black/10 px-3 py-1.5 text-sm font-medium lg:hidden"
              aria-label="Open menu"
            >
              Menu
            </button>
            <h1 className="heading-2 !m-0 truncate">{current}</h1>
          </header>

          {/* Always rendered so Next can validate the page segments; hidden until allowed.
              Don't add a display class (flex/grid/block) to this element, or it would
              override the `hidden` attribute. */}
          <main hidden={!allowed} className="flex-1 p-4 sm:p-6">
            {children}
          </main>
        </div>
      </div>

      {/* Covers the shell until the session is confirmed. */}
      {!allowed && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-0 z-50 grid place-items-center bg-primary-muted"
        >
          <p className="text-body">Loading…</p>
        </div>
      )}
    </>
  );
}