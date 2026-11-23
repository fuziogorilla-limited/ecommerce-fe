"use client";

// components/admin/Login.tsx
// Presentational only: all logic lives in hooks/useProducts.tsx.

import Image from "next/image";
import { useRef, useState } from "react";
import { OTP_LENGTH, useAdminAuth, type AuthView } from "@/hooks/useProducts";

const TITLES: Record<AuthView, { h: string; p: string }> = {
  login: { h: "Admin sign in", p: "Use your administrator email and password." },
  email: { h: "Forgot password", p: "Enter your email and we’ll send you a one-time code." },
  otp: { h: "Enter your code", p: "Check your inbox. The code expires shortly." },
  reset: { h: "Set a new password", p: "Choose a password you haven’t used before." },
};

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

/* -------------------------------- OTP boxes -------------------------------- */

function OtpInput({ value, onChange, disabled }: { value: string; onChange: (v: string) => void; disabled?: boolean }) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length: OTP_LENGTH }, (_, i) => value[i] ?? "");

  const setAt = (i: number, d: string) => {
    const arr = digits.slice();
    arr[i] = d;
    onChange(arr.join("").slice(0, OTP_LENGTH));
  };

  return (
    <div className="flex justify-between gap-2" role="group" aria-label="One-time code">
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          value={d}
          disabled={disabled}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          maxLength={1}
          aria-label={`Digit ${i + 1}`}
          className="input !px-0 h-12 w-full min-w-0 text-center text-lg font-semibold"
          onChange={(e) => {
            const c = e.target.value.replace(/\D/g, "").slice(-1);
            setAt(i, c);
            if (c && i < OTP_LENGTH - 1) refs.current[i + 1]?.focus();
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !digits[i] && i > 0) refs.current[i - 1]?.focus();
            if (e.key === "ArrowLeft" && i > 0) refs.current[i - 1]?.focus();
            if (e.key === "ArrowRight" && i < OTP_LENGTH - 1) refs.current[i + 1]?.focus();
          }}
          onPaste={(e) => {
            const t = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, OTP_LENGTH);
            if (!t) return;
            e.preventDefault();
            onChange(t);
            refs.current[Math.min(t.length, OTP_LENGTH - 1)]?.focus();
          }}
        />
      ))}
    </div>
  );
}

/* --------------------------------- Component ------------------------------- */

export default function Login() {
  const a = useAdminAuth();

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

          <h1 className="heading-2">{TITLES[a.view].h}</h1>
          <p className="text-body mt-1">{TITLES[a.view].p}</p>

          <div aria-live="polite" className="mt-4 space-y-2">
            {a.error && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700" role="alert">
                {a.error}
              </p>
            )}
            {a.info && !a.error && <p className="rounded-lg bg-secondary-soft px-3 py-2 text-[13px] text-secondary">{a.info}</p>}
          </div>

          {a.view === "login" && (
            <form onSubmit={a.signIn} className="mt-5 space-y-4" noValidate>
              <div>
                <label htmlFor="email" className="label">Email</label>
                <input id="email" className="input" type="email" autoComplete="email" value={a.email} onChange={(e) => a.setEmail(e.target.value)} placeholder="admin@example.com" required />
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="password" className="label">Password</label>
                  <button type="button" className="mb-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-secondary hover:underline" onClick={() => a.go("email")}>
                    Forgot password?
                  </button>
                </div>
                <PasswordInput id="password" value={a.password} onChange={a.setPassword} autoComplete="current-password" placeholder="Your password" />
              </div>
              <button type="submit" className="btn-primary w-full" disabled={a.busy}>
                {a.busy ? "Signing in…" : "Sign in"}
              </button>
            </form>
          )}

          {a.view === "email" && (
            <form onSubmit={a.sendOtp} className="mt-5 space-y-4" noValidate>
              <div>
                <label htmlFor="femail" className="label">Email</label>
                <input id="femail" className="input" type="email" autoComplete="email" value={a.email} onChange={(e) => a.setEmail(e.target.value)} placeholder="admin@example.com" required autoFocus />
              </div>
              <button type="submit" className="btn-primary w-full" disabled={a.busy}>
                {a.busy ? "Sending…" : "Send code"}
              </button>
              <button type="button" className="btn-outline w-full" onClick={() => a.go("login")}>Back to sign in</button>
            </form>
          )}

          {a.view === "otp" && (
            <form onSubmit={a.verifyOtp} className="mt-5 space-y-5">
              <OtpInput value={a.otp} onChange={a.setOtp} disabled={a.busy} />
              <button type="submit" className="btn-primary w-full" disabled={a.busy || a.otp.length !== OTP_LENGTH}>
                {a.busy ? "Verifying…" : "Verify code"}
              </button>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-muted">
                <button type="button" className="font-medium text-secondary hover:underline disabled:cursor-not-allowed disabled:opacity-50 disabled:no-underline" disabled={a.busy || a.cooldown > 0} onClick={() => a.sendOtp()}>
                  {a.cooldown > 0 ? `Resend code in ${a.cooldown}s` : "Resend code"}
                </button>
                <button type="button" className="hover:underline" onClick={() => a.go("email")}>Use a different email</button>
              </div>
            </form>
          )}

          {a.view === "reset" && (
            <form onSubmit={a.resetPassword} className="mt-5 space-y-4" noValidate>
              <div>
                <label htmlFor="npw" className="label">New password</label>
                <PasswordInput id="npw" value={a.newPassword} onChange={a.setNewPassword} autoComplete="new-password" placeholder="At least 8 characters" />
              </div>
              <div>
                <label htmlFor="cpw" className="label">Confirm password</label>
                <PasswordInput id="cpw" value={a.confirmPassword} onChange={a.setConfirmPassword} autoComplete="new-password" placeholder="Repeat the password" />
              </div>
              <button type="submit" className="btn-primary w-full" disabled={a.busy}>
                {a.busy ? "Saving…" : "Update password"}
              </button>
            </form>
          )}
        </div>
      </section>
    </main>
  );
}