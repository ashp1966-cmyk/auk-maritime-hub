import { Check, Minus, Plus } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { PortCoverage } from "@/components/port-coverage";
import { PortMap } from "@/components/port-map";
import { RequestForm } from "@/components/request-form";
import { buttonPrimary, buttonSecondary, card, wrap } from "@/components/ui";
import { organisation, pageMeta, siteName } from "@/lib/seo";
import { siteUrl } from "@/lib/site";
import { faqs, gallery, marketplace, platforms, services, stats, steps } from "./content";

const tag = "justify-self-start rounded-auk-sm bg-sky px-2 py-1 text-xs font-semibold text-ink";

function Head({
  eyebrow,
  title,
  children,
  dark,
}: {
  eyebrow: string;
  title: string;
  children?: React.ReactNode;
  dark?: boolean;
}) {
  return (
    <div className="mb-8 grid max-w-2xl gap-2">
      <span className={`text-xs font-semibold ${dark ? "text-sky" : "text-oxblood"}`}>{eyebrow}</span>
      <h2 className={`text-xl font-bold ${dark ? "text-sky-50" : "text-ink"}`}>{title}</h2>
      {children && <p className={dark ? "text-sky-50" : "text-text-2"}>{children}</p>}
    </div>
  );
}

function Ticks({ items }: { items: string[] }) {
  return (
    <ul className="grid gap-2 text-sm">
      {items.map((item) => (
        <li key={item} className="flex gap-2">
          <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-oxblood" />
          {item}
        </li>
      ))}
    </ul>
  );
}

export const metadata: Metadata = pageMeta({
  title: "AUK Maritime Hub: maritime services and supplier marketplace",
  description:
    "Chartering, ports and coastal risk, planned maintenance and audits, and ship inspections from AUK Marine and Mining. Request a service anywhere in the world.",
  path: "/",
  absolute: true,
});

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    organisation,
    { "@type": "WebSite", name: siteName, url: siteUrl, publisher: { "@id": organisation["@id"] } },
    {
      "@type": "FAQPage",
      mainEntity: faqs.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
  ],
};

export default function Home() {
  return (
    <>
      <JsonLd data={structuredData} />
      <div className="py-12">
        <div className={`${wrap} grid items-center gap-8 lg:grid-cols-2`}>
          <div className="min-w-0">
            <span className={`inline-block ${tag}`}>One hub for maritime, ports and coastal services</span>
            <h1 className="mt-4 text-3xl font-bold text-ink">
              Every maritime service. <span className="text-oxblood">One connected hub.</span>
            </h1>
            <p className="mt-4 max-w-xl text-text-2">
              Chartering, ports and coastal risk, planned maintenance and audits, and ship inspections, built by a team
              of master mariners and port managers. Ask for a service anywhere in the world and we route it to the right
              specialist.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href="#request" className={buttonPrimary}>
                Request a service
              </a>
              <a href="#platforms" className={buttonSecondary}>
                Explore the platforms
              </a>
            </div>
          </div>
          <PortMap />
        </div>
      </div>

      <div className="relative flex min-h-80 items-end bg-ink">
        <Image
          src="/img/ship-aerial.jpg"
          alt="Aerial view of a cargo ship under way at sea"
          fill
          sizes="100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-linear-to-b from-transparent from-30% to-ink/80" />
        <div className={`${wrap} relative flex flex-wrap items-end justify-between gap-4 py-6 text-white`}>
          <h2 className="max-w-xl text-3xl font-bold">From the bridge to the boardroom</h2>
          <p className="max-w-sm">
            Chartering, port and inspection work done by people who have commanded ships and run ports.
          </p>
        </div>
      </div>

      <section id="platforms" className="py-12">
        <div className={wrap}>
          <Head eyebrow="The platforms" title="Six platforms, built to work together">
            Each platform stands on its own. Together they cover the ship, the voyage, the port call and the
            inspection.
          </Head>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {platforms.map((p) => (
              <article key={p.title} className={`${card} flex flex-col`}>
                {p.image && (
                  <div className="relative h-40">
                    <Image
                      src={p.image.src}
                      alt={p.image.alt}
                      fill
                      sizes="(min-width: 1024px) 360px, (min-width: 768px) 50vw, 100vw"
                      className="object-cover"
                    />
                  </div>
                )}
                <div className="flex flex-1 flex-col items-start gap-3 p-6">
                  <span className={tag}>{p.tag}</span>
                  <h3 className="text-xl font-bold text-ink">{p.title}</h3>
                  <p className="text-text-2">{p.text}</p>
                  <Ticks items={p.points} />
                  <p className="mt-auto flex flex-wrap gap-x-5 gap-y-1">
                    {[{ href: p.href, link: p.link }, ...(("more" in p && p.more) || [])].map((l) => (
                      <a key={l.href} href={l.href} target="_blank" rel="noopener" className="font-semibold text-sea underline">
                        {l.link}
                      </a>
                    ))}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="request" className="on-dark bg-ink py-12 text-sky-50">
        <div className={`${wrap} grid items-start gap-8 lg:grid-cols-2`}>
          <div>
            <Head dark eyebrow="Request a service" title="Tell us what you need. We route it.">
              Surveys, inspections, audits, chartering support, port and coastal studies, training or logistics. Describe
              the job and where it is, and the right specialist replies.
            </Head>
            <ol className="grid gap-4">
              {steps.map((s, i) => (
                <li key={s.title} className="border-t border-sea pt-3">
                  <span className="text-xs font-semibold text-sky">Step {i + 1}</span>
                  <h3 className="text-xl font-bold">{s.title}</h3>
                  <p>{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
          <RequestForm />
        </div>
      </section>

      <section id="marketplace" className="py-12">
        <div className={wrap}>
          <Head eyebrow="Marketplace" title="Buyers and suppliers, on one exchange">
            Buyers browse the supplier directory and post a request. Suppliers quote, both sides message and the buyer
            awards. Contracts and payment stay off the platform.
          </Head>
          <div className="grid gap-4 md:grid-cols-3">
            {marketplace.map((m) => (
              <article key={m.title} className={`${card} grid content-start gap-3 p-6`}>
                <span className={tag}>{m.tag}</span>
                <h3 className="text-xl font-bold text-ink">{m.title}</h3>
                <Ticks items={m.points} />
              </article>
            ))}
          </div>
          <p className="mt-4 text-sm text-text-2">
            Anyone can{" "}
            <Link href="/suppliers" className="text-sea underline">
              browse the supplier directory
            </Link>
            .{" "}
            <Link href="/join" className="text-sea underline">
              Join the marketplace
            </Link>{" "}
            to post a request, quote or send a message.
          </p>
        </div>
      </section>

      <section id="about" className="bg-sky py-12">
        <div className={wrap}>
          <div className="mb-8 grid max-w-2xl gap-2">
            <span className="text-xs font-semibold text-oxblood">Behind the hub</span>
            <h2 className="text-xl font-bold text-ink">Run by people who have done the job</h2>
            <p>
              AUK Marine and Mining was established in 2012. The team has commanded ships, piloted them, run ports and
              audited fleets, and builds software only for problems it has met itself.
            </p>
          </div>
          <dl className={`${card} grid grid-cols-2 gap-6 p-6 lg:grid-cols-4`}>
            {stats.map((s) => (
              <div key={s.label} className="flex min-w-0 flex-col-reverse justify-end">
                <dt className="text-sm text-text-2">{s.label}</dt>
                <dd className="text-3xl font-bold text-ink">{s.value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {gallery.map((g) => (
              <figure key={g.src} className="min-w-0">
                <div className="relative h-48 overflow-hidden rounded-auk-md">
                  <Image
                    src={g.src}
                    alt={g.alt}
                    fill
                    sizes="(min-width: 1024px) 270px, (min-width: 640px) 50vw, 100vw"
                    className="object-cover"
                  />
                </div>
                <figcaption className="pt-1 text-sm">{g.caption}</figcaption>
              </figure>
            ))}
          </div>
          <ul aria-label="Services" className="mt-6 flex flex-wrap gap-2">
            {services.map((s) => (
              <li key={s} className="rounded-auk-sm border border-border bg-surface px-3 py-1 text-sm font-semibold text-ink">
                {s}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="faq" className="py-12">
        <div className="mx-auto w-full max-w-3xl px-4 sm:px-6">
          <Head eyebrow="Questions" title="Before you ask" />
          {faqs.map((f) => (
            <details key={f.q} className="group border-b border-border py-4">
              <summary className="flex cursor-pointer list-none justify-between gap-4 font-semibold [&::-webkit-details-marker]:hidden">
                {f.q}
                <Plus aria-hidden="true" className="size-5 shrink-0 text-oxblood group-open:hidden" />
                <Minus aria-hidden="true" className="hidden size-5 shrink-0 text-oxblood group-open:block" />
              </summary>
              <p className="mt-2 text-text-2">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <PortCoverage />
    </>
  );
}
