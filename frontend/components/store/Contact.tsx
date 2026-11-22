"use client";

// components/store/Contact.tsx
import { useState } from "react";
import { useContactInfo, useSendInquiry } from "@/hooks/useProducts";
import { SITE } from "@/lib/site";

const ENQUIRY_TYPES = [
  "Energy / Solar",
  "Machinery & Equipment",
  "Industrial Supplies",
  "Installation / Technical Support",
  "Bulk Order",
  "Project Enquiry",
  "Other",
];

const HELP = [
  { title: "Energy", text: "Solar PV, batteries, inverters, BESS, electrical equipment and related solutions." },
  { title: "Machinery", text: "Industrial, construction, agricultural, workshop and other business equipment." },
  { title: "Industrial Supplies", text: "PPE, workwear, packaging, cleaning, maintenance, electrical and workplace essentials." },
  { title: "Installation & Projects", text: "Installation, setup and technical support for applicable equipment and solutions." },
];

const EMPTY = { name: "", phone_number: "", email: "", company: "", enquiry_type: "", message: "" };

function Channel({
  label, value, text, href, cta, external,
}: {
  label: string; value: string; text: string; href: string; cta: string; external?: boolean;
}) {
  return (
    <div className="flex flex-col gap-3 py-8 md:px-8 md:first:pl-0 md:last:pr-0">
      <p className="eyebrow">{label}</p>
      <p className="heading-3 break-all">{value}</p>
      <p className="text-body">{text}</p>
      <a
        href={href}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        className="link-arrow mt-1"
      >
        {cta} →
      </a>
    </div>
  );
}

export default function Contact() {
  const { phone, phoneHref, email, emailHref, wa, hours } = useContactInfo();
  const { send, sending, sent, error } = useSendInquiry();
  const [form, setForm] = useState(EMPTY);

  const set =
    (k: keyof typeof EMPTY) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [k]: e.target.value }));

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
    if (ok) setForm(EMPTY);
  }

  const enquireLink = wa("Hello Fuzio Gorilla, I would like to enquire about your products and services.");
  const quoteLink = wa(
    "Hello Fuzio Gorilla, I would like to request a quote.\n\nProduct / equipment / project needed:\nQuantity or specification:\nDelivery location:"
  );

  return (
    <>
      {/* Hero */}
      <section className="container-page pb-12 pt-16 sm:pb-16 sm:pt-24 lg:pt-32">
        <p className="eyebrow mb-5">Contact {SITE.name}</p>
        <h1 className="heading-display max-w-4xl">
          Let&apos;s get the job <span className="underline decoration-tertiary decoration-[6px] underline-offset-[10px]">moving.</span>
        </h1>
        <p className="text-lead mt-8 max-w-2xl">
          Looking for equipment, industrial supplies, an energy solution or installation support? Tell us what
          you&apos;re working on and we&apos;ll help you find the right way forward.
        </p>
      </section>

      {/* Channels */}
      <section className="container-page">
        <p className="eyebrow border-t border-line pt-6">Fastest response</p>
        <div className="grid divide-y divide-line md:grid-cols-3 md:divide-x md:divide-y-0">
          <Channel
            external
            label="WhatsApp"
            value="Chat with us"
            text="Send a product name, specification, quantity, project details or even a photo."
            href={enquireLink}
            cta="Chat on WhatsApp"
          />
          <Channel
            label="Phone"
            value={phone}
            text="Speak directly with our team during working hours."
            href={phoneHref}
            cta="Call us"
          />
          <Channel
            label="Email"
            value={email}
            text="For quotations, project enquiries and formal business requests."
            href={emailHref}
            cta="Send an email"
          />
        </div>
      </section>

      {/* How we can help */}
      <section className="container-page section">
        <div className="grid gap-10 border-t border-line pt-10 lg:grid-cols-3 lg:gap-16">
          <div className="space-y-3">
            <p className="eyebrow">How we can help</p>
            <h2 className="heading-2">Tell us about the job.</h2>
          </div>
          <dl className="grid gap-x-12 gap-y-8 sm:grid-cols-2 lg:col-span-2">
            {HELP.map((h) => (
              <div key={h.title} className="space-y-1.5">
                <dt className="heading-3">{h.title}</dt>
                <dd className="text-body">{h.text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Form + info */}
      <section className="container-page pb-16 sm:pb-24">
        <div className="grid gap-12 border-t border-line pt-10 lg:grid-cols-5 lg:gap-20">
          <div className="space-y-10 lg:col-span-2">
            <div className="space-y-4">
              <p className="eyebrow">Working hours</p>
              <ul className="space-y-2">
                {hours.map((h) => (
                  <li key={h.label} className="flex justify-between gap-4 text-sm sm:text-base">
                    <span>{h.label}</span>
                    <span className="text-muted">{h.value}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="space-y-3">
              <p className="eyebrow">Find us</p>
              <h3 className="heading-3">{SITE.location}</h3>
              <p className="text-body">
                Our operations are based in Nairobi, serving customers and projects across Kenya.
              </p>
              <p className="text-small">{SITE.legalName}</p>
            </div>
          </div>

          <form onSubmit={onSubmit} className="space-y-5 lg:col-span-3">
            <div className="space-y-1">
              <p className="eyebrow">Send an enquiry</p>
              <h2 className="heading-2">Tell us about the job.</h2>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="name" className="label">Name</label>
                <input id="name" required className="input" value={form.name} onChange={set("name")} autoComplete="name" />
              </div>
              <div>
                <label htmlFor="phone" className="label">Phone</label>
                <input id="phone" required type="tel" className="input" value={form.phone_number} onChange={set("phone_number")} autoComplete="tel" />
              </div>
              <div>
                <label htmlFor="email" className="label">Email</label>
                <input id="email" required type="email" className="input" value={form.email} onChange={set("email")} autoComplete="email" />
              </div>
              <div>
                <label htmlFor="company" className="label">
                  Company <span className="font-normal text-muted">(optional)</span>
                </label>
                <input id="company" className="input" value={form.company} onChange={set("company")} autoComplete="organization" />
              </div>
            </div>

            <div>
              <label htmlFor="type" className="label">Enquiry type</label>
              <select id="type" required className="input" value={form.enquiry_type} onChange={set("enquiry_type")}>
                <option value="" disabled>Select an enquiry type</option>
                {ENQUIRY_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="message" className="label">Message</label>
              <textarea id="message" required rows={5} className="input resize-y" value={form.message} onChange={set("message")} />
            </div>

            {sent && (
              <p role="status" className="border-l-4 border-tertiary pl-4 text-sm font-medium">
                Thank you. Your enquiry has been sent and our team will be in touch.
              </p>
            )}
            {error && (
              <p role="alert" className="border-l-4 border-red-500 pl-4 text-sm font-medium text-red-700">
                {error}
              </p>
            )}

            <button type="submit" disabled={sending} className="btn-secondary w-full sm:w-auto">
              {sending ? "Sending..." : "Send Enquiry"}
            </button>
            <p className="text-small">
              By submitting this form, you&apos;re requesting that {SITE.name} contacts you regarding your enquiry.
            </p>
          </form>
        </div>
      </section>

      {/* Closing */}
      <section className="section-dark">
        <div className="container-page flex flex-col gap-6 py-14 sm:py-20 md:flex-row md:items-end md:justify-between">
          <div className="max-w-xl space-y-3">
            <h2 className="heading-1">Have a requirement? Send it our way.</h2>
            <p className="text-lead">
              Whether it&apos;s a product, piece of equipment or complete solution, start with what you need and
              we&apos;ll take it from there.
            </p>
          </div>
          <a href={quoteLink} target="_blank" rel="noopener noreferrer" className="btn-primary shrink-0">
            WhatsApp Us
          </a>
        </div>
      </section>
    </>
  );
}