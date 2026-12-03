import { auth } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CoverageBadge } from "@/components/coverage-badge";
import { RfqDetails } from "@/components/rfq-details";
import { SimplePage } from "@/components/simple-page";
import { StatusBadge } from "@/components/status-badge";
import { card } from "@/components/ui";
import { getApprovedSupplier, getSupplierRfq, matchesCoverage } from "@/lib/rfq";

export const metadata: Metadata = { title: "Request", robots: { index: false } };

async function Request({ params }: Pick<PageProps<"/supplier/requests/[id]">, "params">) {
  await auth.protect();
  const supplier = await getApprovedSupplier();
  const { id } = await params;
  const rfq = supplier && (await getSupplierRfq(supplier.orgId, id));
  if (!supplier || !rfq) notFound();

  return (
    <SimplePage title={rfq.title}>
      <p className="flex flex-wrap items-center gap-3">
        <StatusBadge status={rfq.status} />
        {matchesCoverage(rfq, supplier.profile) && <CoverageBadge />}
        <Link href="/supplier/requests" className="text-sea underline">
          Back to requests
        </Link>
      </p>
      <section className={`${card} grid max-w-2xl gap-4 p-6`}>
        <RfqDetails rfq={rfq} />
      </section>
      <p className="text-text-2">Quoting is not available yet.</p>
    </SimplePage>
  );
}

export default function Page({ params }: PageProps<"/supplier/requests/[id]">) {
  return (
    <Suspense>
      <Request params={params} />
    </Suspense>
  );
}
