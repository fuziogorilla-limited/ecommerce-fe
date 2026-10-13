import Link from "next/link";
import {
  FaArrowRight,
  FaCheck,
  FaWhatsapp,
  FaSearch,
  FaClipboardCheck,
  FaTruck,
  FaTools,
  FaHeadset,
} from "react-icons/fa";

import { waLink } from "@/lib/utils";

const INDUSTRIES = [
  "Construction",
  "Manufacturing",
  "Energy & Solar",
  "Automotive",
  "Agriculture",
  "Logistics & Warehousing",
  "Mining",
  "Oil & Gas",
  "Welding & Fabrication",
  "Utilities",
  "Marine & Ports",
  "Railway",
  "Offices & Facilities",
] as const;

const PROCESS = [
  { icon: FaSearch, title: "Understand", body: "We learn about the application, project and intended outcome." },
  { icon: FaClipboardCheck, title: "Recommend", body: "We identify suitable products, equipment or solutions." },
  { icon: FaTruck, title: "Deliver", body: "We coordinate the required equipment and materials and get them where they need to be." },
  { icon: FaTools, title: "Implement", body: "Where applicable, we handle installation, setup and commissioning." },
  { icon: FaHeadset, title: "Support", body: "We remain available for technical assistance and future requirements." },
] as const;

const WHAT_WE_DO = [
  { label: "ENERGY", title: "Power for business.", body: "Solar PV, energy storage, inverters, electrical equipment and related energy systems for businesses and projects." },
  { label: "MACHINERY & EQUIPMENT", title: "Equipment that works.", body: "Machinery, tools and equipment for industrial, construction, agricultural, workshop and commercial applications." },
  { label: "INDUSTRIAL SUPPLIES", title: "Everyday essentials.", body: "PPE, workwear, maintenance products, packaging, cleaning supplies, electrical accessories and everyday workplace essentials." },
] as const;

const BELIEFS = [
  { title: "Practicality", body: "We focus on solutions that work in real operating environments." },
  { title: "Quality", body: "We seek reliable products and equipment from established manufacturers and suppliers." },
  { title: "Value", body: "We consider suitability, performance, durability and cost when helping customers choose a solution." },
  { title: "Reliability", body: "Businesses depend on their equipment and supplies. We aim to make every stage, from selection to delivery and implementation, straightforward." },
  { title: "Long-term support", body: "Our relationship with a customer doesn't have to end when a product is delivered. Where required, we provide installation, technical assistance and ongoing support." },
] as const;

export default function About() {
  return (
    <main className="w-full overflow-x-hidden bg-bg">
      {/* =========================================================
          HERO
      ========================================================= */}
      <section className="bg-ink px-4 py-10 text-paper sm:px-6 sm:py-14">
        <div className="mx-auto max-w-[1240px]">
          <div className="grid items-end gap-8 lg:grid-cols-[1.4fr_0.6fr]">
            <div>
              <div className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-accent">
                About Fuzio Gorilla
              </div>

              <h1 className="mt-3 max-w-3xl text-3xl font-black leading-[1.05] tracking-tight sm:text-5xl">
                Built for the businesses
                <br />
                that keep things moving.
              </h1>

              <p className="mt-5 max-w-2xl text-sm leading-relaxed text-steel-light sm:text-[15px]">
                Our business spans energy, machinery and industrial supplies,
                serving companies, projects and organizations across Kenya.
              </p>
            </div>

            <div className="border-l border-white/15 pl-5 lg:pb-1">
              <div className="font-mono text-[10px] font-bold uppercase tracking-[0.15em] text-accent">
                Our approach
              </div>

              <p className="mt-2 text-[13px] leading-relaxed text-steel-light">
                Fuzio Gorilla provides the products, equipment and solutions
                businesses need to operate, build and grow.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          WHAT WE DO + OUR APPROACH
      ========================================================= */}
      <section className="px-4 py-14 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-[1240px]">
          <div className="grid gap-8 lg:grid-cols-[0.7fr_1.3fr]">
            <div>
              <div className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-accent-dark">
                What We Do
              </div>

              <h2 className="mt-3 max-w-sm text-3xl font-black leading-tight tracking-tight sm:text-4xl">
                Supply. Install. Support.
              </h2>
            </div>

            <div className="max-w-3xl lg:pt-1">
              <p className="text-xl font-bold leading-relaxed tracking-tight text-ink sm:text-2xl">
                Where a project requires more than a product, we provide
                installation, setup and technical support to help put the
                solution into operation.
              </p>
            </div>
          </div>

          {/* What we do columns */}
          <div className="mt-14 border-t border-ink/10">
            <div className="grid divide-y divide-ink/10 lg:grid-cols-3 lg:divide-x lg:divide-y-0">
              {WHAT_WE_DO.map((step, index) => (
                <div
                  key={step.label}
                  className={[
                    "relative px-0 py-7 lg:py-9",
                    index === 0 ? "lg:pl-0 lg:pr-8" : "lg:px-8",
                    index === WHAT_WE_DO.length - 1 ? "lg:pr-0" : "",
                  ].join(" ")}
                >
                  <div className="font-mono text-[11px] font-bold tracking-[0.12em] text-accent-dark">
                    {step.label}
                  </div>

                  <h3 className="mt-3 text-lg font-extrabold tracking-tight">
                    {step.title}
                  </h3>

                  <p className="mt-3 text-[13.5px] leading-relaxed text-steel">
                    {step.body}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Our approach */}
          <div className="mt-10 grid gap-0 border border-ink/10 lg:grid-cols-[1fr_1.5fr]">
            <div className="bg-ink p-7 text-paper sm:p-9">
              <div className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-accent">
                Our approach
              </div>

              <h3 className="mt-3 text-2xl font-black leading-tight">
                Practical. Reliable. Straightforward.
              </h3>
            </div>

            <div className="p-7 sm:p-9">
              <p className="max-w-2xl text-[15px] font-semibold leading-relaxed text-ink">
                We believe good solutions should be practical, fit their
                intended application and deliver real value. We focus on
                understanding the job, selecting suitable products and
                equipment, and providing the support required to get the work
                done.
              </p>

              <p className="mt-6 text-[12px] font-bold uppercase tracking-wide text-steel">
                The job comes first.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          OUR STORY + WHAT WE BELIEVE
      ========================================================= */}
      <section className="px-4 pb-14 sm:px-6 sm:pb-20">
        <div className="mx-auto max-w-[1240px]">
          <div className="grid gap-8 lg:grid-cols-[0.7fr_1.3fr]">
            <div>
              <div className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-accent-dark">
                Our Story
              </div>

              <h2 className="mt-3 max-w-sm text-3xl font-black leading-tight tracking-tight sm:text-4xl">
                Built from a simple idea.
              </h2>
            </div>

            <div className="max-w-3xl lg:pt-1">
              <p className="text-xl font-bold leading-relaxed tracking-tight text-ink sm:text-2xl">
                Businesses shouldn&apos;t have to struggle to find the
                products, equipment and technical solutions required to get
                work done.
              </p>

              <p className="mt-5 text-[15px] leading-relaxed text-steel">
                Fuzio Gorilla started with industrial supplies and has grown
                into a broader business serving energy, machinery and
                industrial operations. Our goal is to bring dependable
                products, capable equipment and practical solutions together
                under one brand.
              </p>
            </div>
          </div>

          {/* What we believe */}
          <div className="mt-14 grid gap-0 border border-ink/10 lg:grid-cols-[1fr_1.5fr]">
            <div className="bg-ink p-7 text-paper sm:p-9">
              <div className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-accent">
                What we believe
              </div>

              <h3 className="mt-3 text-2xl font-black leading-tight">
                The job comes first.
              </h3>
            </div>

            <div className="p-7 sm:p-9">
              <div className="grid gap-6 sm:grid-cols-2">
                {BELIEFS.map((item) => (
                  <div key={item.title}>
                    <div className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-wide text-ink">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center bg-accent text-ink">
                        <FaCheck size={9} />
                      </span>

                      {item.title}
                    </div>

                    <p className="mt-2 text-[13px] leading-relaxed text-steel">
                      {item.body}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          HOW WE WORK
      ========================================================= */}
      <section className="bg-ink-2 px-4 py-14 text-paper sm:px-6 sm:py-16">
        <div className="mx-auto max-w-[1240px]">
          <div className="mb-9 grid gap-5 lg:grid-cols-[1fr_1fr] lg:items-end">
            <div>
              <div className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-accent">
                How We Work
              </div>

              <h2 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-[28px]">
                From requirement to operation.
              </h2>
            </div>

            <p className="max-w-lg text-[13px] leading-relaxed text-steel-light lg:justify-self-end">
              We keep the process simple: understand the job, recommend the
              right solution, deliver it and support it once it is running.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-px border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-5">
            {PROCESS.map((step, index) => {
              const Icon = step.icon;

              return (
                <div
                  key={step.title}
                  className="group bg-ink-2 p-6 transition-colors hover:bg-ink"
                >
                  <div className="flex items-center justify-between">
                    <Icon
                      size={17}
                      className="text-accent transition-transform group-hover:scale-110"
                    />

                    <span className="font-mono text-[11px] font-bold tracking-[0.12em] text-steel-light">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>

                  <h4 className="mb-2 mt-8 text-[15px] font-extrabold text-paper">
                    {step.title}
                  </h4>

                  <p className="text-[13px] leading-relaxed text-steel-light">
                    {step.body}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =========================================================
          INDUSTRIES WE SERVE
      ========================================================= */}
      <section className="px-4 py-14 sm:px-6 sm:py-16">
        <div className="mx-auto max-w-[1240px]">
          <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <div className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-accent-dark">
                Industries We Serve
              </div>

              <h2 className="mt-2 max-w-md text-2xl font-extrabold tracking-tight sm:text-[28px]">
                Built for the work you do.
              </h2>

              <p className="mt-3 max-w-md text-[13.5px] leading-relaxed text-steel">
                We serve companies and projects across:
              </p>
            </div>

            <div className="flex flex-wrap content-start gap-2.5 lg:pt-1">
              {INDUSTRIES.map((industry) => (
                <span
                  key={industry}
                  className="rounded-full border border-ink/15 px-3.5 py-2 text-[12.5px] font-semibold text-steel transition-colors hover:border-accent hover:bg-accent hover:text-ink"
                >
                  {industry}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          CTA
      ========================================================= */}
      <section className="bg-accent px-4 py-12 text-center text-ink sm:px-6 sm:py-14">
        <div className="mx-auto max-w-[1240px]">
          <div className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-ink/60">
            More than products
          </div>

          <h2 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">
            Practical solutions for business.
          </h2>

          <p className="mx-auto mb-6 mt-2.5 max-w-xl text-[13.5px] font-semibold leading-relaxed">
            From powering a facility with solar energy to equipping a workshop
            or keeping a construction site supplied, Fuzio Gorilla helps
            businesses get the equipment and resources required to do the job.
            <br />
            Products. Equipment. Solutions.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/products"
              className="group inline-flex items-center gap-2 border-2 border-ink bg-ink px-6 py-3 text-[13px] font-bold uppercase tracking-wide text-paper transition-colors hover:bg-paper hover:text-ink"
            >
              Explore our products

              <FaArrowRight
                size={11}
                className="transition-transform group-hover:translate-x-1"
              />
            </Link>

            <a
              href={waLink(
                "Hello Fuzio Gorilla, I have a question about your products."
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 border-2 border-ink px-6 py-3 text-[13px] font-bold uppercase tracking-wide transition-colors hover:bg-ink hover:text-paper"
            >
              <FaWhatsapp />
              Talk to our team
            </a>
          </div>
        </div>
      </section>

      {/* Brand sign-off */}
      <section className="bg-ink px-4 py-8 text-center text-paper sm:px-6">
        <div className="mx-auto max-w-[1240px]">
          <div className="text-lg font-black tracking-tight">
            Fuzio Gorilla
          </div>

          <div className="mt-1 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-steel-light">
            Energy • Machinery • Industrial Supplies
          </div>

          <div className="mt-3 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-accent">
            Tougher than the job.
          </div>
        </div>
      </section>

      {/* Bottom industrial stripe */}
      <div className="h-[7px] bg-[repeating-linear-gradient(135deg,var(--color-accent)_0_12px,var(--color-ink)_12px_24px)]" />
    </main>
  );
}