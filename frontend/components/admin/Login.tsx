"use client";

// components/admin/Login.tsx
// Presentational only: all auth logic lives in hooks/useAdmin.ts (useAdminAuth).
// Render this on a page OUTSIDE the admin layout, because useAdminAuth registers the
// global "session expired" handler and the layout should be the one that owns it.

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useAdminAuth } from "@/hooks/useAdmin";

/* ------------------------------ Password field ----------------------------- */

function PasswordInput({
  id, value, onChange, autoComplete, placeholder,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete: string;
  placeholder?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        id={id}
        className="input pr-16"
        type={show ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        placeholder={placeholder}
        required
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="absolute inset-y-0 right-3 text-[11px] font-medium uppercase tracking-[0.12em] text-muted hover:text-secondary"
        aria-label={show ? "Hide password" : "Show password"}
      >
        {show ? "Hide" : "Show"}
      </button>
    </div>
  );
}

/* --------------------------------- Component ------------------------------- */

export default function Login({ redirectTo = "/admin/dashboard/overview" }: { redirectTo?: string }) {
  const router = useRouter();
  const { ready, isAuthenticated, login, pending, error } = useAdminAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Covers both "already signed in" and "just signed in".
  useEffect(() => {
    if (ready && isAuthenticated) router.replace(redirectTo);
  }, [ready, isAuthenticated, redirectTo, router]);

  const signIn = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await login({ email: email.trim(), password });
    } catch {
      /* the ApiError is exposed as `error` and rendered below */
    }
  };

  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      {/* Brand panel */}
      <aside className="section-dark relative hidden overflow-hidden lg:block">
        <Image src="/hero.png" alt="" fill priority sizes="50vw" className="object-cover" />
        <div aria-hidden className="absolute inset-0 bg-secondary/80" />
        <div className="relative flex h-full flex-col justify-between p-12">
          <div className="flex items-center gap-3">
            <span className="icon-box font-heading font-bold">FG</span>
            <span className="font-heading text-lg">Fuzio Gorilla</span>
          </div>
          <div className="max-w-md space-y-4">
            <p className="eyebrow">Admin portal</p>
            <h2 className="heading-display">
              Manage the business, <span className="text-highlight">simply.</span>
            </h2>
            <p className="text-lead">Inventory, orders, suppliers and settings in one place.</p>
          </div>
          <p className="text-small !text-primary/60">Tougher than the job.</p>
        </div>
      </aside>

      {/* Form panel */}
      <section className="flex items-center justify-center bg-primary-muted px-4 py-10 sm:px-8">
        <div className="card w-full max-w-md p-6 shadow-(--shadow-card) sm:p-8">
          <div className="mb-6 flex items-center gap-3 lg:hidden">
            <span className="icon-box font-heading font-bold">FG</span>
            <span className="font-heading text-lg">Fuzio Gorilla</span>
          </div>

          <h1 className="heading-2">Admin sign in</h1>
          <p className="text-body mt-1">Use your administrator email and password.</p>

          <div aria-live="polite" className="mt-4 space-y-2">
            {error && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700" role="alert">
                {error.message}
              </p>
            )}
          </div>

          <form onSubmit={signIn} className="mt-5 space-y-4" noValidate>
            <div>
              <label htmlFor="email" className="label">Email</label>
              <input
                id="email"
                className="input"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@example.com"
                required
              />
            </div>
            <div>
              <label htmlFor="password" className="label">Password</label>
              <PasswordInput
                id="password"
                value={password}
                onChange={setPassword}
                autoComplete="current-password"
                placeholder="Your password"
              />
            </div>
            <button type="submit" className="btn-primary w-full" disabled={pending}>
              {pending ? "Signing in…" : "Sign in"}
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}