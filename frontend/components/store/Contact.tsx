"use client";

// components/store/Contact.tsx
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useContactInfo, useSendInquiry } from "@/hooks/useProducts";
import { SITE } from "@/lib/site";

/** `value` is what the API stores; `hint` explains the category once it's chosen. */
const ENQUIRY_TYPES: { value: string; hint?: string }[] = [
  { value: "Energy / Solar", hint: "Solar PV, batteries, inverters, BESS, electrical equipment and related solutions." },
  { value: "Machinery & Equipment", hint: "Industrial, construction, agricultural, workshop and other business equipment." },
  { value: "Industrial Supplies", hint: "PPE, workwear, packaging, cleaning, maintenance, electrical and workplace essentials." },
  { value: "Installation / Technical Support", hint: "Installation, setup and technical support for applicable equipment and solutions." },
  { value: "Bulk Order" },
  { value: "Project Enquiry" },
  { value: "Other" },
];

const EMPTY = { name: "", phone_number: "", email: "", company: "", enquiry_type: "", message: "" };

function ContactRow({ label, value, href }: { label: string; value: string; href: string }) {
  return (
    <a href={href} className="flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-secondary-soft">
      <span className="text-small">{label}</span>
      <span className="break-all text-right text-[13px] font-medium">{value}</span>
    </a>
  );
}

export default function Contact() {
  const { phone, phoneHref, email, emailHref, wa, hours } = useContactInfo();
  const { send, sending, error } = useSendInquiry();
  const [form, setForm] = useState(EMPTY);
  const [submitted, setSubmitted] = useState<{ name: string } | null>(null);
  const thanksRef = useRef<HTMLDivElement>(null);

  // move focus to the confirmation so screen-reader users hear it
  useEffect(() => {
    if (submitted) thanksRef.current?.focus();
  }, [submitted]);

  const set =
    (k: keyof typeof EMPTY) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [k]: e.target.value }));

  const selectedType = ENQUIRY_TYPES.find((t) => t.value === form.enquiry_type);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const ok = await send({
      name: form.name.trim(),
      phone_number: form.phone_number.trim(),
      email: form.email.trim(),
      company: form.company.trim() || undefined,
      enquiry_type: form.enquiry_type,
      message: form.message.trim(),
    });
    if (ok) {
      setSubmitted({ name: form.name.trim().split(" ")[0] || "there" });
      setForm(EMPTY);
    }
  }

  const enquireLink = wa("Hello Fuzio Gorilla, I would like to enquire about your products and services.");
  const quoteLink = wa(
    "Hello Fuzio Gorilla, I would like to request a quote.\n\nProduct / equipment / project needed:\nQuantity or specification:\nDelivery location:"
  );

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

      <section className="container-page pb-16 sm:pb-24">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-14 xl:grid-cols-[minmax(0,1fr)_24rem]">
          {/* Form (second on mobile, so the quick channels come first) */}
          <div className="order-2 lg:order-1">
            {submitted ? (
              <div
                ref={thanksRef}
                tabIndex={-1}
                role="status"
                className="card space-y-5 p-6 outline-none sm:p-10"
              >
                <span className="flex size-12 items-center justify-center rounded-full bg-tertiary text-secondary">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-6">
                    <path d="m5 12 5 5 9-10" />
                  </svg>
                </span>
                <div className="space-y-2">
                  <h2 className="heading-1">Thank you, {submitted.name}.</h2>
                  <p className="text-lead max-w-md">
                    Your enquiry has been sent and our team will be in touch. For anything urgent, WhatsApp or a call
                    is quickest.
                  </p>
                </div>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <button type="button" onClick={() => setSubmitted(null)} className="btn-outline btn-sm">
                    Send another enquiry
                  </button>
                  <Link href="/products" className="btn-secondary btn-sm">
                    Browse products
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={onSubmit} className="card space-y-6 p-5 sm:p-8">
                <h2 className="heading-2">Send an enquiry</h2>

                <fieldset>
                  <legend className="label">What do you need help with?</legend>
                  <div className="flex flex-wrap gap-2">
                    {ENQUIRY_TYPES.map((t) => (
                      <label key={t.value} className="cursor-pointer">
                        <input
                          type="radio"
                          name="enquiry_type"
                          value={t.value}
                          required
                          checked={form.enquiry_type === t.value}
                          onChange={set("enquiry_type")}
                          className="peer sr-only"
                        />
                        <span className="chip transition-colors hover:border-secondary peer-checked:border-secondary peer-checked:bg-secondary peer-checked:text-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-tertiary">
                          {t.value}
                        </span>
                      </label>
                    ))}
                  </div>
                  {selectedType?.hint && <p className="text-body mt-3">{selectedType.hint}</p>}
                </fieldset>

                <div>
                  <label htmlFor="message" className="label">
                    Tell us about the job
                  </label>
                  <textarea
                    id="message"
                    required
                    rows={5}
                    className="input resize-y"
                    placeholder="The product or equipment, the quantity or specification, and where it's going."
                    value={form.message}
                    onChange={set("message")}
                  />
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="name" className="label">Name</label>
                    <input id="name" required className="input" value={form.name} onChange={set("name")} autoComplete="name" />
                  </div>
                  <div>
                    <label htmlFor="phone" className="label">Phone</label>
                    <input
                      id="phone"
                      required
                      type="tel"
                      className="input"
                      placeholder="+254 700 000 000"
                      value={form.phone_number}
                      onChange={set("phone_number")}
                      autoComplete="tel"
                    />
                  </div>
                  <div>
                    <label htmlFor="email" className="label">Email</label>
                    <input id="email" required type="email" className="input" value={form.email} onChange={set("email")} autoComplete="email" />
                  </div>
                  <div>
                    <label htmlFor="company" className="label">
                      Company <span className="font-normal normal-case tracking-normal text-muted">(optional)</span>
                    </label>
                    <input id="company" className="input" value={form.company} onChange={set("company")} autoComplete="organization" />
                  </div>
                </div>

                {error && (
                  <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-800">
                    {error}
                  </p>
                )}

                <div className="space-y-3">
                  <button type="submit" disabled={sending} className="btn-secondary w-full sm:w-auto">
                    {sending ? "Sending…" : "Send enquiry"}
                  </button>
                  <p className="text-small">
                    By submitting this form, you&apos;re requesting that {SITE.name} contacts you regarding your enquiry.
                  </p>
                </div>
              </form>
            )}
          </div>

          {/* Quick channels */}
          <aside className="order-1 space-y-4 lg:order-2 lg:sticky lg:top-24 lg:self-start">
            <div className="space-y-4 rounded-2xl bg-tertiary p-6 text-secondary">
              <div className="space-y-1.5">
                <h2 className="heading-2">Fastest response</h2>
                <p className="text-[13px] leading-relaxed text-secondary/80">
                  Chat with us on WhatsApp. Send a product name, specification, quantity, project details or even a
                  photo.
                </p>
              </div>
              <div className="flex flex-col gap-2">
                <a href={enquireLink} target="_blank" rel="noopener noreferrer" className="btn-secondary w-full">
                  Chat on WhatsApp
                </a>
                <a href={quoteLink} target="_blank" rel="noopener noreferrer" className="btn-outline w-full !border-secondary/40">
                  Request a quote
                </a>
              </div>
            </div>

            <div className="card divide-y divide-line overflow-hidden">
              <ContactRow label="Call" value={phone} href={phoneHref} />
              <ContactRow label="Email" value={email} href={emailHref} />

              <div className="space-y-3 px-5 py-4">
                <h3 className="heading-3">Working hours</h3>
                <ul className="space-y-1.5 text-[13px]">
                  {hours.map((h) => (
                    <li key={h.label} className="flex justify-between gap-4">
                      <span>{h.label}</span>
                      <span className="text-muted">{h.value}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-1.5 px-5 py-4">
                <h3 className="heading-3">{SITE.location}</h3>
                <p className="text-body">
                  Our operations are based in Nairobi, serving customers and projects across Kenya.
                </p>
                <p className="text-small">{SITE.legalName}</p>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}