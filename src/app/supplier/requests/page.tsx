import { auth } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CoverageBadge } from "@/components/coverage-badge";
import { SimplePage } from "@/components/simple-page";
import { StatusBadge } from "@/components/status-badge";
import { card } from "@/components/ui";
import { formatDate } from "@/lib/documents";
import { getApprovedSupplier, getSupplierRfqs, matchesCoverage } from "@/lib/rfq";

export const metadata: Metadata = { title: "Requests", robots: { index: false } };

async function Requests() {
  await auth.protect();
  const supplier = await getApprovedSupplier();
  if (!supplier) return <p>Requests are shown to approved supplier organisations only.</p>;
  const rows = await getSupplierRfqs(supplier.orgId);
  if (!rows.length) return <p className="text-text-2">No requests yet.</p>;

  return (
    <ul className="grid max-w-2xl gap-4">
      {rows.map((rfq) => (
        <li key={rfq.id} className={`${card} grid gap-2 p-6`}>
          <Link href={`/supplier/requests/${rfq.id}`} className="text-xl font-bold break-words text-sea underline">
            {rfq.title}
          </Link>
          <p className="flex flex-wrap items-center gap-3">
            <StatusBadge status={rfq.status} />
            {matchesCoverage(rfq, supplier.profile) && <CoverageBadge />}
          </p>
          <p className="text-sm text-text-2">
            {[rfq.category, rfq.port, rfq.country].filter(Boolean).join(", ")}. Deadline {formatDate(rfq.deadline)}.
          </p>
        </li>
      ))}
    </ul>
  );
}

export default function Page() {
  return (
    <SimplePage title="Requests">
      <Suspense fallback={<p className="text-text-2">Loading</p>}>
        <Requests />
      </Suspense>
    </SimplePage>
  );
}
