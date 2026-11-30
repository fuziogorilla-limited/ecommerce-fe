"use client";

// components/store/Contact.tsx
import { useState, type ChangeEvent, type FormEvent } from "react";
import { useContactInfo, useInquiryTypes, useSubmitInquiry } from "@/hooks/useGuest";

type FormState = {
  name: string;
  phone_number: string;
  email: string;
  company: string;
  enquiry_type: string;
  message: string;
};

const EMPTY_FORM: FormState = {
  name: "",
  phone_number: "",
  email: "",
  company: "",
  enquiry_type: "",
  message: "",
};

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-1 text-[11px] text-red-700">
      {message}
    </p>
  );
}

export default function Contact() {
  const contact = useContactInfo();
  const types = useInquiryTypes();
  const { submit, sent, message: successMessage, pending, error, fieldErrors, reset } = useSubmitInquiry();

  const [form, setForm] = useState<FormState>(EMPTY_FORM);

  const set =
    (key: keyof FormState) =>
    (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    try {
      await submit({
        name: form.name.trim(),
        phone_number: form.phone_number.trim(),
        email: form.email.trim() || null,
        company: form.company.trim() || undefined,
        enquiry_type: form.enquiry_type,
        message: form.message.trim(),
      });
      setForm(EMPTY_FORM);
    } catch {
      /* stored in `error` / `fieldErrors` and shown below */
    }
  }

  const inquiryTypes = types.data ?? [];
  const typesLoading = types.loading && inquiryTypes.length === 0;
  // Errors with no matching field (throttled, network, ...) show above the button.
  const generalError = error && Object.keys(fieldErrors).length === 0 ? error.message : null;
  const hasDetails = contact.phone || contact.email || contact.hours.length > 0 || contact.hasWhatsApp;

  return (
    <>
      {/* Heading */}
      <section className="container-page pb-8 pt-12 sm:pb-12 sm:pt-16 lg:pt-24">
        <h1 className="max-w-3xl font-heading text-4xl font-normal leading-[1.08] tracking-tight sm:text-5xl">
          Let&apos;s get the job moving.
        </h1>
        <p className="text-lead mt-5 max-w-xl">
          Looking for equipment, industrial supplies, an energy solution or installation support? Tell us what
          you&apos;re working on and we&apos;ll help you find the right way forward.
        </p>
      </section>

      <section className="section pt-0 sm:pt-0 lg:pt-0">
        <div className="container-page grid gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)] lg:gap-14">
          {/* Form */}
          <div className="card p-5 sm:p-8">
            {sent ? (
              <div className="space-y-4 py-6" role="status">
                <h2 className="heading-2">Message sent</h2>
                <p className="text-body max-w-md">
                  {successMessage || "Thank you. We have your enquiry and will get back to you shortly."}
                </p>
                <button type="button" onClick={reset} className="btn-outline btn-sm">
                  Send another enquiry
                </button>
              </div>
            ) : (
              <form onSubmit={onSubmit} noValidate className="space-y-5">
                <div className="space-y-1">
                  <h2 className="heading-2">Send an enquiry</h2>
                  <p className="text-small">Fields marked * are required.</p>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="name" className="label">
                      Full name *
                    </label>
                    <input
                      id="name"
                      className="input"
                      autoComplete="name"
                      maxLength={50}
                      value={form.name}
                      onChange={set("name")}
                      aria-invalid={Boolean(fieldErrors.name)}
                    />
                    <FieldError message={fieldErrors.name} />
                  </div>
                  <div>
                    <label htmlFor="company" className="label">
                      Company
                    </label>
                    <input
                      id="company"
                      className="input"
                      autoComplete="organization"
                      maxLength={100}
                      value={form.company}
                      onChange={set("company")}
                      aria-invalid={Boolean(fieldErrors.company)}
                    />
                    <FieldError message={fieldErrors.company} />
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="phone_number" className="label">
                      Phone *
                    </label>
                    <input
                      id="phone_number"
                      type="tel"
                      className="input"
                      autoComplete="tel"
                      maxLength={20}
                      placeholder="0712 345 678"
                      value={form.phone_number}
                      onChange={set("phone_number")}
                      aria-invalid={Boolean(fieldErrors.phone_number)}
                    />
                    <FieldError message={fieldErrors.phone_number} />
                  </div>
                  <div>
                    <label htmlFor="email" className="label">
                      Email
                    </label>
                    <input
                      id="email"
                      type="email"
                      className="input"
                      autoComplete="email"
                      value={form.email}
                      onChange={set("email")}
                      aria-invalid={Boolean(fieldErrors.email)}
                    />
                    <FieldError message={fieldErrors.email} />
                  </div>
                </div>

                <div>
                  <label htmlFor="enquiry_type" className="label">
                    What is your enquiry about? *
                  </label>
                  <select
                    id="enquiry_type"
                    className="input"
                    value={form.enquiry_type}
                    onChange={set("enquiry_type")}
                    disabled={typesLoading}
                    aria-invalid={Boolean(fieldErrors.enquiry_type)}
                  >
                    <option value="">{typesLoading ? "Loading…" : "Select an enquiry type"}</option>
                    {inquiryTypes.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                  <FieldError message={fieldErrors.enquiry_type} />
                  {types.error && (
                    <p className="mt-1 text-[11px] text-red-700">
                      Couldn&apos;t load enquiry types.{" "}
                      <button type="button" onClick={types.refetch} className="underline">
                        Try again
                      </button>
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="message" className="label">
                    Message *
                  </label>
                  <textarea
                    id="message"
                    rows={5}
                    className="input resize-none"
                    placeholder="Tell us the product, quantity or specification, and where it's going."
                    value={form.message}
                    onChange={set("message")}
                    aria-invalid={Boolean(fieldErrors.message)}
                  />
                  <FieldError message={fieldErrors.message} />
                </div>

                {generalError && (
                  <p role="alert" className="rounded-lg bg-red-50 px-3.5 py-2.5 text-[13px] text-red-700">
                    {error?.isThrottled
                      ? "You've sent a few enquiries already. Please try again later."
                      : generalError}
                  </p>
                )}

                <button type="submit" disabled={pending} className="btn-primary w-full sm:w-auto">
                  {pending ? "Sending…" : "Send enquiry"}
                </button>
              </form>
            )}
          </div>

          {/* Business details (from the info saved in Configurations) */}
          <aside className="space-y-6 lg:pt-2">
            <h2 className="heading-2">Prefer to talk?</h2>

            {contact.loading && !hasDetails ? (
              <div className="space-y-3">
                <div className="skeleton h-4 w-1/2" />
                <div className="skeleton h-4 w-2/3" />
                <div className="skeleton h-4 w-1/3" />
              </div>
            ) : !hasDetails ? (
              <p className="text-body">Use the form and we&apos;ll get back to you.</p>
            ) : (
              <dl className="space-y-5 text-[13px]">
                {contact.phone && (
                  <div>
                    <dt className="label">Phone</dt>
                    <dd>
                      <a href={contact.phoneHref} className="hover:underline">
                        {contact.phone}
                      </a>
                    </dd>
                  </div>
                )}
                {contact.email && (
                  <div>
                    <dt className="label">Email</dt>
                    <dd>
                      <a href={contact.emailHref} className="break-all hover:underline">
                        {contact.email}
                      </a>
                    </dd>
                  </div>
                )}
                {contact.hours.length > 0 && (
                  <div>
                    <dt className="label">Opening hours</dt>
                    {contact.hours.map((h) => (
                      <dd key={h.label} className="flex justify-between gap-4 border-b border-line py-1.5">
                        <span>{h.label}</span>
                        <span className="text-muted">{h.value}</span>
                      </dd>
                    ))}
                  </div>
                )}
              </dl>
            )}

            {contact.hasWhatsApp && (
              <a
                href={contact.wa("Hello Fuzio Gorilla, I'd like to make an enquiry.")}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary w-full sm:w-auto"
              >
                Chat on WhatsApp
              </a>
            )}
          </aside>
        </div>
      </section>
    </>
  );
}