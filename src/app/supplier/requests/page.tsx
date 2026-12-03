import { auth } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CoverageBadge } from "@/components/coverage-badge";
import { SimplePage } from "@/components/simple-page";
import { StatusBadge } from "@/components/status-badge";
import { card } from "@/components/ui";
import { Unread } from "@/components/unread";
import { formatDate } from "@/lib/documents";
import { getUnread } from "@/lib/messages";
import { quoteState } from "@/lib/quote-options";
import { getOwnQuoteStatuses } from "@/lib/quotes";
import { getActorId, getApprovedSupplier, getSupplierRfqs, matchesCoverage } from "@/lib/rfq";

export const metadata: Metadata = { title: "Requests", robots: { index: false } };

async function Requests() {
  await auth.protect();
  const supplier = await getApprovedSupplier();
  if (!supplier) return <p>Requests are shown to approved supplier organisations only.</p>;
  const rows = await getSupplierRfqs(supplier.orgId);
  if (!rows.length) return <p className="text-text-2">No requests yet.</p>;
  const userId = await getActorId();
  const [quotes, unread] = await Promise.all([
    getOwnQuoteStatuses(
      supplier.orgId,
      rows.map((r) => r.id),
    ),
    userId ? getUnread(userId, supplier.orgId, "supplier") : new Map<string, number>(),
  ]);

  return (
    <ul className="grid max-w-2xl gap-4">
      {rows.map((rfq) => (
        <li key={rfq.id} className={`${card} grid gap-2 p-6`}>
          <Link href={`/supplier/requests/${rfq.id}`} prefetch={false} className="text-xl font-bold break-words text-sea underline">
            {rfq.title}
          </Link>
          <p className="flex flex-wrap items-center gap-3">
            <StatusBadge status={rfq.status} />
            {matchesCoverage(rfq, supplier.profile) && <CoverageBadge />}
            <span className="text-sm">Your quote:</span>
            <StatusBadge status={quoteState(quotes.find((q) => q.rfqId === rfq.id)?.status)} />
            <Unread count={unread.get(rfq.id) ?? 0} />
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
