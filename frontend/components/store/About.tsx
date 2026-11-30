"use client";

// components/store/About.tsx
import Link from "next/link";
import { SITE } from "@/lib/site";
import { useContactInfo } from "@/hooks/useGuest";

const PILLARS = [
  {
    tag: "Energy",
    title: "Power for business.",
    text: "Solar PV, energy storage, inverters, electrical equipment and related energy systems for businesses and projects.",
  },
  {
    tag: "Machinery & Equipment",
    title: "Equipment that works.",
    text: "Machinery, tools and equipment for industrial, construction, agricultural, workshop and commercial applications.",
  },
  {
    tag: "Industrial Supplies",
    title: "Everyday essentials.",
    text: "PPE, workwear, maintenance products, packaging, cleaning supplies, electrical accessories and everyday workplace essentials.",
  },
];

const VALUES = [
  { title: "Practicality", text: "We focus on solutions that work in real operating environments." },
  { title: "Quality", text: "We seek reliable products and equipment from established manufacturers and suppliers." },
  { title: "Value", text: "We consider suitability, performance, durability and cost when helping customers choose a solution." },
  {
    title: "Reliability",
    text: "Businesses depend on their equipment and supplies. We aim to make every stage, from selection to delivery and implementation, straightforward.",
  },
  {
    title: "Long-term support",
    text: "Our relationship with a customer doesn't have to end when a product is delivered. Where required, we provide installation, technical assistance and ongoing support.",
  },
];

const PROCESS = [
  { n: "01", title: "Understand", text: "We learn about the application, project and intended outcome." },
  { n: "02", title: "Recommend", text: "We identify suitable products, equipment or solutions." },
  { n: "03", title: "Deliver", text: "We coordinate the required equipment and materials and get them where they need to be." },
  { n: "04", title: "Implement", text: "Where applicable, we handle installation, setup and commissioning." },
  { n: "05", title: "Support", text: "We remain available for technical assistance and future requirements." },
];

const INDUSTRIES = [
  "Construction", "Manufacturing", "Energy & Solar", "Automotive", "Agriculture",
  "Logistics & Warehousing", "Mining", "Oil & Gas", "Welding & Fabrication",
  "Utilities", "Marine & Ports", "Railway", "Offices & Facilities",
];

function Header({ eyebrow, title, children }: { eyebrow: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-8 max-w-3xl space-y-3 sm:mb-12">
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="heading-1">{title}</h2>
      {children}
    </div>
  );
}

export default function About() {
  // WhatsApp number comes from the business info the admin saves in Configurations.
  const contact = useContactInfo();

  return (
    <>
      {/* Hero */}
      <section className="section-dark">
        <div className="container-page py-16 sm:py-24 lg:py-28">
          <div className="max-w-3xl space-y-6">
            <p className="eyebrow">About {SITE.name}</p>
            <h1 className="heading-display">
              Built for the businesses that <span className="text-highlight">keep things moving.</span>
            </h1>
            <p className="text-lead">
              Our business spans energy, machinery and industrial supplies, serving companies, projects and
              organizations across Kenya.
            </p>
          </div>
        </div>
      </section>

      {/* Approach intro + What we do */}
      <section className="section">
        <div className="container-page">
          <div className="mb-12 grid gap-8 lg:grid-cols-2 lg:gap-16">
            <div className="space-y-3">
              <p className="eyebrow">Our approach</p>
              <p className="heading-2">
                Fuzio Gorilla provides the products, equipment and solutions businesses need to operate, build and grow.
              </p>
            </div>
            <div className="space-y-3 lg:pt-8">
              <p className="eyebrow">What we do</p>
              <h2 className="heading-1">Supply. Install. Support.</h2>
              <p className="text-lead">
                Where a project requires more than a product, we provide installation, setup and technical support
                to help put the solution into operation.
              </p>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3 lg:gap-6">
            {PILLARS.map((p) => (
              <div key={p.tag} className="card card-hover space-y-3 p-6 sm:p-8">
                <span className="chip uppercase tracking-wider">{p.tag}</span>
                <h3 className="heading-2">{p.title}</h3>
                <p className="text-body">{p.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Practical. Reliable. Straightforward. */}
      <section className="section section-muted">
        <div className="container-page grid gap-8 lg:grid-cols-2 lg:items-center lg:gap-16">
          <div className="space-y-4">
            <p className="eyebrow">Our approach</p>
            <h2 className="heading-1">Practical. Reliable. Straightforward.</h2>
            <p className="text-lead">
              We believe good solutions should be practical, fit their intended application and deliver real value.
              We focus on understanding the job, selecting suitable products and equipment, and providing the support
              required to get the work done.
            </p>
          </div>
          <blockquote className="rounded-3xl bg-secondary p-8 text-primary sm:p-12">
            <p className="heading-1">
              The job <span className="text-highlight">comes first.</span>
            </p>
          </blockquote>
        </div>
      </section>

      {/* Story */}
      <section className="section">
        <div className="container-page grid gap-8 lg:grid-cols-2 lg:gap-16">
          <div className="space-y-3">
            <p className="eyebrow">Our story</p>
            <h2 className="heading-1">Built from a simple idea.</h2>
          </div>
          <div className="space-y-5">
            <p className="text-lead !text-secondary">
              Businesses shouldn&apos;t have to struggle to find the products, equipment and technical solutions
              required to get work done.
            </p>
            <p className="text-lead">
              Fuzio Gorilla started with industrial supplies and has grown into a broader business serving energy,
              machinery and industrial operations. Our goal is to bring dependable products, capable equipment and
              practical solutions together under one brand.
            </p>
          </div>
        </div>
      </section>

      {/* Beliefs */}
      <section className="section section-dark">
        <div className="container-page">
          <Header eyebrow="What we believe" title="The job comes first." />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
            {VALUES.map((v) => (
              <div key={v.title} className="rounded-2xl border border-primary/15 bg-primary/5 p-6">
                <h3 className="heading-3 text-tertiary">{v.title}</h3>
                <p className="text-body mt-2">{v.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How we work */}
      <section className="section">
        <div className="container-page">
          <Header eyebrow="How we work" title="From requirement to operation.">
            <p className="text-lead">
              We keep the process simple: understand the job, recommend the right solution, deliver it and support
              it once it is running.
            </p>
          </Header>
          <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 lg:gap-5">
            {PROCESS.map((s) => (
              <li key={s.n} className="card space-y-2 p-5">
                <span className="font-heading text-3xl font-bold text-tertiary-dark">{s.n}</span>
                <h3 className="heading-3">{s.title}</h3>
                <p className="text-body">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Industries */}
      <section className="section section-muted">
        <div className="container-page">
          <Header eyebrow="Industries we serve" title="Built for the work you do.">
            <p className="text-lead">We serve companies and projects across:</p>
          </Header>
          <ul className="flex flex-wrap gap-2 sm:gap-3">
            {INDUSTRIES.map((i) => (
              <li key={i} className="chip">
                {i}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* More than products */}
      <section className="section">
        <div className="container-page">
          <div className="rounded-3xl bg-tertiary p-8 text-secondary sm:p-12 lg:p-16">
            <div className="max-w-3xl space-y-4">
              <p className="eyebrow !text-secondary/70">More than products</p>
              <h2 className="heading-1">Practical solutions for business.</h2>
              <p className="text-lead !text-secondary/80">
                From powering a facility with solar energy to equipping a workshop or keeping a construction site
                supplied, Fuzio Gorilla helps businesses get the equipment and resources required to do the job.
              </p>
              <p className="heading-3">Products. Equipment. Solutions.</p>
              <div className="flex flex-col gap-3 pt-2 sm:flex-row">
                <Link href="/products" className="btn-secondary">
                  Explore our products
                </Link>
                {/* WhatsApp when a number has been saved, otherwise the contact page. */}
                {contact.hasWhatsApp ? (
                  <a
                    href={contact.wa("Hello Fuzio Gorilla, I have a question about your products.")}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-outline !border-secondary/40"
                  >
                    Talk to our team
                  </a>
                ) : (
                  <Link href="/contact" className="btn-outline !border-secondary/40">
                    Talk to our team
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Sign-off */}
      <section className="section-dark">
        <div className="container-page py-12 text-center sm:py-16">
          <p className="font-heading text-3xl font-bold sm:text-4xl">{SITE.name}</p>
          <p className="eyebrow mt-2">{SITE.tagline}</p>
          <p className="heading-3 mt-4 text-tertiary">Tougher than the job.</p>
        </div>
      </section>
    </>
  );
}