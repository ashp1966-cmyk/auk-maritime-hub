import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache, Suspense } from "react";
import { Disclaimer } from "@/components/disclaimer";
import { JsonLd } from "@/components/json-ld";
import { SimplePage } from "@/components/simple-page";
import { TierBadge } from "@/components/tier-badge";
import { buttonPrimary, card } from "@/components/ui";
import { getCategoryNames, getPublicSupplier, redactContacts } from "@/lib/directory";
import { pageMeta } from "@/lib/seo";
import { siteUrl } from "@/lib/site";

const load = cache(getPublicSupplier);

export async function generateMetadata({ params }: PageProps<"/suppliers/[id]">): Promise<Metadata> {
  const supplier = await load((await params).id);
  if (!supplier) return { title: "Supplier not found", robots: { index: false } };
  return pageMeta({
    title: supplier.name,
    description: redactContacts(supplier.summary).slice(0, 160) || `${supplier.name} on AUK Maritime Hub.`,
    path: `/suppliers/${supplier.id}`,
  });
}

async function Profile({ params }: Pick<PageProps<"/suppliers/[id]">, "params">) {
  const supplier = await load((await params).id);
  if (!supplier) notFound();
  const categories = await getCategoryNames([supplier.orgId]);
  const rows = [
    ["Summary", redactContacts(supplier.summary)],
    ["Service categories", categories.map((c) => c.name).join(", ")],
    ["Countries served", supplier.countries.join(", ")],
    ["Ports served", supplier.ports.join(", ")],
  ];
  // Only web links are shown.
  const website = supplier.website && /^https?:\/\//i.test(supplier.website) ? supplier.website : null;

  return (
    <SimplePage title={supplier.name}>
      {/* load() returns approved suppliers only. */}
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Organization",
          name: supplier.name,
          url: `${siteUrl}/suppliers/${supplier.id}`,
          description: redactContacts(supplier.summary) || undefined,
          areaServed: supplier.countries.length ? supplier.countries : undefined,
          sameAs: website ?? undefined,
        }}
      />
      <p className="flex flex-wrap items-center gap-3">
        <TierBadge tier={supplier.tier} />
        <Link href="/suppliers" className="text-sea underline">
          Back to directory
        </Link>
      </p>
      <Disclaimer kind="supplier" />
      <section className={`${card} grid max-w-2xl gap-4 p-6`}>
        <dl className="grid gap-3">
          {rows.map(([label, value]) => (
            <div key={label}>
              <dt className="text-sm font-semibold">{label}</dt>
              <dd className="break-words whitespace-pre-line">{value || "Not provided"}</dd>
            </div>
          ))}
          <div>
            <dt className="text-sm font-semibold">Website</dt>
            <dd className="break-words">
              {website ? (
                <a href={website} target="_blank" rel="noopener nofollow" className="text-sea underline">
                  {website}
                </a>
              ) : (
                "Not provided"
              )}
            </dd>
          </div>
        </dl>
        {/* Signed-out visitors are sent to sign-in by the proxy and returned here. */}
        <Link
          href={`/buyer/rfqs/new?supplier=${supplier.id}`}
          prefetch={false}
          className={`${buttonPrimary} justify-self-start`}
        >
          Request a quote
        </Link>
      </section>
    </SimplePage>
  );
}

export default function Page({ params }: PageProps<"/suppliers/[id]">) {
  return (
    <Suspense>
      <Profile params={params} />
    </Suspense>
  );
}
