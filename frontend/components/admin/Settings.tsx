"use client";

// components/admin/Settings.tsx
// Account settings for the signed-in admin. Currently: change password.
// All logic lives in hooks/useAdmin.ts (usePasswordReset).

import { OTP_LENGTH, usePasswordReset } from "@/hooks/useAdmin";
import { Notice, PageHeader } from "@/components/admin/ui";

function PasswordCard() {
  const p = usePasswordReset();

  const stepNumber = p.step === "email" ? 1 : p.step === "otp" ? 2 : 3;

  return (
    <section className="card max-w-md space-y-5 p-5 sm:p-6" aria-labelledby="password-heading">
      <div className="space-y-1">
        <h2 id="password-heading" className="heading-2">
          Change password
        </h2>
        {p.step !== "done" && (
          <p className="text-small">Step {stepNumber} of 3</p>
        )}
      </div>

      {p.step === "done" ? (
        <>
          <Notice tone="success">Your password has been changed. Use it the next time you sign in.</Notice>
          <button type="button" onClick={p.restart} className="btn-outline btn-sm">
            Done
          </button>
        </>
      ) : (
        <form
          onSubmit={p.step === "email" ? p.sendCode : p.step === "otp" ? p.verifyCode : p.savePassword}
          noValidate
          className="space-y-4"
        >
          {p.step === "email" && (
            <>
              <p className="text-body">
                Enter your admin email and we&apos;ll send a {OTP_LENGTH}-digit code to confirm it&apos;s you.
              </p>
              <div>
                <label htmlFor="pw-email" className="label">
                  Admin email
                </label>
                <input
                  id="pw-email"
                  type="email"
                  autoComplete="email"
                  className="input"
                  value={p.email}
                  onChange={(e) => p.setEmail(e.target.value)}
                />
              </div>
            </>
          )}

          {p.step === "otp" && (
            <>
              <p className="text-body">
                We sent a {OTP_LENGTH}-digit code to {p.email.trim()}.
              </p>
              <div>
                <label htmlFor="pw-otp" className="label">
                  Verification code
                </label>
                <input
                  id="pw-otp"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={OTP_LENGTH}
                  className="input tracking-[0.4em]"
                  value={p.otp}
                  onChange={(e) => p.setOtp(e.target.value.replace(/\D/g, ""))}
                />
              </div>
              <button
                type="button"
                onClick={() => p.sendCode()}
                disabled={p.busy || p.cooldown > 0}
                className="link-arrow disabled:no-underline disabled:opacity-50"
              >
                {p.cooldown > 0 ? `Resend code in ${p.cooldown}s` : "Resend code"}
              </button>
            </>
          )}

          {p.step === "reset" && (
            <>
              <div>
                <label htmlFor="pw-new" className="label">
                  New password
                </label>
                <input
                  id="pw-new"
                  type="password"
                  autoComplete="new-password"
                  className="input"
                  value={p.newPassword}
                  onChange={(e) => p.setNewPassword(e.target.value)}
                />
                <p className="text-small mt-1.5">At least 8 characters.</p>
              </div>
              <div>
                <label htmlFor="pw-confirm" className="label">
                  Confirm new password
                </label>
                <input
                  id="pw-confirm"
                  type="password"
                  autoComplete="new-password"
                  className="input"
                  value={p.confirmPassword}
                  onChange={(e) => p.setConfirmPassword(e.target.value)}
                />
              </div>
            </>
          )}

          {p.error && <Notice>{p.error}</Notice>}

          <div className="flex justify-end">
            <button type="submit" disabled={p.busy} className="btn-secondary btn-sm">
              {p.busy
                ? "Please wait…"
                : p.step === "email"
                  ? "Send code"
                  : p.step === "otp"
                    ? "Verify code"
                    : "Change password"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

export default function Settings() {
  return (
    <>
      <PageHeader title="Settings" description="Manage your admin account." />
      <PasswordCard />
    </>
  );
}