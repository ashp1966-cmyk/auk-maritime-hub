import { auth } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CoverageBadge } from "@/components/coverage-badge";
import { Disclaimer } from "@/components/disclaimer";
import { SimplePage } from "@/components/simple-page";
import { StatusBadge } from "@/components/status-badge";
import { card } from "@/components/ui";
import { Unread } from "@/components/unread";
import { formatDate } from "@/lib/documents";
import { getUnread } from "@/lib/messages";
import { quoteState } from "@/lib/quote-options";
import { getOwnQuoteStatuses } from "@/lib/quotes";
import {
  getActorId,
  getApprovedSupplier,
  getSupplierRfqs,
  matchesCoverage,
} from "@/lib/rfq";

export const metadata: Metadata = { title: "Requests" };

async function Requests({
  searchParams,
}: Pick<PageProps<"/supplier/requests">, "searchParams">) {
  await auth.protect();
  const supplier = await getApprovedSupplier();
  if (!supplier)
    return <p>Requests are shown to approved supplier organisations only.</p>;
  const rows = await getSupplierRfqs(supplier.orgId);
  const userId = await getActorId();
  const [quotes, unread] = await Promise.all([
    getOwnQuoteStatuses(
      supplier.orgId,
      rows.map((r) => r.id),
    ),
    userId
      ? getUnread(userId, supplier.orgId, "supplier")
      : new Map<string, number>(),
  ]);

  const tab = (await searchParams).tab === "inactive" ? "inactive" : "active";
  const quoted = (id: string) => quotes.some((q) => q.rfqId === id);
  const active = rows.filter((r) => r.status === "open");
  const inactive = rows.filter((r) => r.status !== "open");
  const counters = [
    [
      "New matching requests",
      active.filter(
        (r) => !quoted(r.id) && matchesCoverage(r, supplier.profile),
      ).length,
    ],
    ["Needs your quote", active.filter((r) => !quoted(r.id)).length],
    ["Quoted", rows.filter((r) => quoted(r.id)).length],
    ["Closed or awarded", inactive.length],
  ] as const;
  const shown = tab === "active" ? active : inactive;
  const tabClass = (name: string) =>
    `border-b-2 px-3 py-2 text-sm font-semibold ${tab === name ? "border-oxblood text-ink" : "border-transparent text-text-2"}`;

  return (
    <div className="grid max-w-2xl gap-4">
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {counters.map(([label, n]) => (
          <li key={label} className={`${card} p-4`}>
            <p className="text-2xl font-bold text-ink">{n}</p>
            <p className="text-sm text-text-2">{label}</p>
          </li>
        ))}
      </ul>
      <nav className="flex border-b border-border">
        <Link href="/supplier/requests" className={tabClass("active")}>
          Active ({active.length})
        </Link>
        <Link
          href="/supplier/requests?tab=inactive"
          className={tabClass("inactive")}
        >
          Inactive ({inactive.length})
        </Link>
      </nav>
      {shown.length === 0 && (
        <p className="text-text-2">
          {tab === "active"
            ? "No open requests right now. Requests that match your categories and areas appear here. Keep your profile up to date to receive relevant ones."
            : "Nothing here yet."}
        </p>
      )}
      <ul className="grid gap-4">
        {shown.map((rfq) => (
          <li key={rfq.id} className={`${card} grid gap-2 p-6`}>
            <Link
              href={`/supplier/requests/${rfq.id}`}
              prefetch={false}
              className="text-xl font-bold break-words text-sea underline"
            >
              {rfq.title}
            </Link>
            <p className="flex flex-wrap items-center gap-3">
              <StatusBadge status={rfq.status} />
              {matchesCoverage(rfq, supplier.profile) && <CoverageBadge />}
              <span className="text-sm">Your quote:</span>
              <StatusBadge
                status={quoteState(
                  quotes.find((q) => q.rfqId === rfq.id)?.status,
                )}
              />
              <Unread count={unread.get(rfq.id) ?? 0} />
            </p>
            <p className="text-sm text-text-2">
              {[rfq.category, rfq.port, rfq.country].filter(Boolean).join(", ")}
              . Deadline {formatDate(rfq.deadline)}.
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Page({
  searchParams,
}: PageProps<"/supplier/requests">) {
  return (
    <SimplePage title="Requests">
      <Disclaimer kind="quote" />
      <Suspense fallback={<p className="text-text-2">Loading</p>}>
        <Requests searchParams={searchParams} />
      </Suspense>
    </SimplePage>
  );
}
