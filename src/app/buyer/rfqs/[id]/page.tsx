import { auth } from "@clerk/nextjs/server";
import { and, asc, eq, sql } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ActionForm } from "@/components/action-form";
import { Disclaimer } from "@/components/disclaimer";
import { RfqDetails } from "@/components/rfq-details";
import { SimplePage } from "@/components/simple-page";
import { StatusBadge } from "@/components/status-badge";
import { Unread } from "@/components/unread";
import { buttonDestructive, buttonPrimary, buttonSecondary, card } from "@/components/ui";
import { getDb } from "@/db";
import { orgs, rfqInvites, supplierProfiles } from "@/db/schema";
import { supplierCovers } from "@/lib/categories";
import { formatDate } from "@/lib/documents";
import { getThreadSuppliers } from "@/lib/messages";
import { formatAmount, formatTime, quoteState } from "@/lib/quote-options";
import { getBuyerQuotes } from "@/lib/quotes";
import { getActorId, getBuyer, getBuyerRfq } from "@/lib/rfq";
import { changeRfq } from "../../actions";
import { RfqForm } from "../../rfq-form";

export const metadata: Metadata = { title: "Request", robots: { index: false } };

const section = `${card} grid max-w-2xl gap-4 p-6`;
const heading = "text-xl font-bold text-ink";

// Call only with an RFQ id that getBuyerRfq has returned.
const getInvited = (rfqId: string) =>
  getDb()
    .select({ orgId: orgs.id, name: orgs.name, profileId: supplierProfiles.id, status: supplierProfiles.status })
    .from(rfqInvites)
    .innerJoin(orgs, eq(orgs.id, rfqInvites.supplierOrgId))
    .innerJoin(supplierProfiles, eq(supplierProfiles.orgId, orgs.id))
    .where(eq(rfqInvites.rfqId, rfqId))
    .orderBy(asc(orgs.name));

async function countMatching(categoryId: string) {
  const [row] = await getDb()
    .select({ n: sql<number>`count(*)`.mapWith(Number) })
    .from(supplierProfiles)
    .where(and(supplierCovers(supplierProfiles.orgId, categoryId), eq(supplierProfiles.status, "approved")));
  return row.n;
}

function Change({ id, intent, label, style }: { id: string; intent: string; label: string; style: string }) {
  return (
    <ActionForm action={changeRfq}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="intent" value={intent} />
      <button type="submit" className={`${style} justify-self-start`}>
        {label}
      </button>
    </ActionForm>
  );
}

async function Request({ params }: Pick<PageProps<"/buyer/rfqs/[id]">, "params">) {
  await auth.protect();
  const buyer = await getBuyer();
  const { id } = await params;
  const rfq = buyer && (await getBuyerRfq(buyer.orgId, id));
  if (!buyer || !rfq) notFound();

  const targeted = rfq.visibility === "targeted";
  const [invited, matching] = await Promise.all([
    targeted ? getInvited(rfq.id) : [],
    targeted ? 0 : countMatching(rfq.categoryId),
  ]);
  const isDraft = rfq.status === "draft";
  const [quotes, threads] = await Promise.all([
    getBuyerQuotes(buyer.orgId, rfq.id),
    getThreadSuppliers(buyer.orgId, rfq.id, await getActorId()),
  ]);

  return (
    <SimplePage title={rfq.title}>
      <p className="flex flex-wrap items-center gap-3">
        <StatusBadge status={rfq.status} />
        {targeted ? "Targeted" : "Open to the category"}
        <Link href="/dashboard" className="text-sea underline">
          Back to dashboard
        </Link>
      </p>
      <section className={section}>
        <RfqDetails rfq={rfq} />
      </section>
      <section className={section}>
        {targeted ? (
          <>
            <h2 className={heading}>{isDraft ? "Suppliers to invite" : "Invited suppliers"}</h2>
            {invited.length === 0 && <p className="text-text-2">None picked.</p>}
            <ul className="grid gap-1">
              {invited.map((s) => (
                <li key={s.orgId}>
                  {s.status === "approved" ? (
                    <Link href={`/suppliers/${s.profileId}`} className="text-sea underline">
                      {s.name}
                    </Link>
                  ) : (
                    `${s.name} (no longer listed)`
                  )}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <>
            <h2 className={heading}>Matching suppliers</h2>
            <p>{matching} approved in this category.</p>
          </>
        )}
      </section>
      {!isDraft && (
        <section className={`${card} grid max-w-4xl gap-4 p-6`}>
          <h2 className={heading}>Quotes</h2>
          {quotes.length === 0 ? (
            <p className="text-text-2">No quotes yet.</p>
          ) : (
            <div className="grid gap-3">
              <Disclaimer kind="quote" />
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-border text-sm">
                      <th className="py-2 pr-4">Supplier</th>
                      <th className="py-2 pr-4 text-right">Price</th>
                      <th className="py-2 pr-4">Currency</th>
                      <th className="py-2 pr-4">Valid until</th>
                      <th className="py-2 pr-4">Submitted</th>
                      <th className="py-2 pr-4">Status</th>
                      <th className="py-2">
                        <span className="sr-only">View</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {quotes.map((q) => (
                      <tr key={q.id} className="border-b border-border">
                        <td className="py-2 pr-4">{q.supplier}</td>
                        <td className="py-2 pr-4 text-right">{formatAmount(q.amount)}</td>
                        <td className="py-2 pr-4">{q.currency}</td>
                        <td className="py-2 pr-4">{q.validUntil}</td>
                        <td className="py-2 pr-4">{formatTime(q.submittedAt)}</td>
                        <td className="py-2 pr-4">
                          <StatusBadge status={quoteState(q.status)} />
                        </td>
                        <td className="py-2">
                          <Link href={`/buyer/rfqs/${rfq.id}/quotes/${q.id}`} className="text-sea underline">
                            View
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      )}
      {threads.length > 0 && (
        <section className={section}>
          <h2 className={heading}>Messages</h2>
          <ul className="grid gap-2">
            {threads.map((t) => (
              <li key={t.org_id} className="flex flex-wrap items-center gap-3">
                <Link
                  href={`/buyer/rfqs/${rfq.id}/messages/${t.org_id}`}
                  prefetch={false}
                  className="text-sea underline"
                >
                  {t.name}
                </Link>
                <Unread count={t.unread} />
              </li>
            ))}
          </ul>
        </section>
      )}
      {isDraft && (
        <section className={section}>
          <h2 className={heading}>Edit draft</h2>
          <RfqForm
            defaults={{ ...rfq, deadline: formatDate(rfq.deadline), suppliers: invited.map((s) => s.orgId) }}
          />
        </section>
      )}
      {(isDraft || rfq.status === "open") && (
        <section className={section}>
          <h2 className={heading}>Actions</h2>
          {isDraft && <Change id={rfq.id} intent="publish" label="Publish saved draft" style={buttonPrimary} />}
          {buyer.isOrgAdmin ? (
            <>
              {rfq.status === "open" && (
                <Change id={rfq.id} intent="close" label="Close request" style={buttonSecondary} />
              )}
              <Change id={rfq.id} intent="cancel" label="Cancel request" style={buttonDestructive} />
            </>
          ) : (
            <p className="text-text-2">Only organisation admins can close or cancel a request.</p>
          )}
        </section>
      )}
    </SimplePage>
  );
}

export default function Page({ params }: PageProps<"/buyer/rfqs/[id]">) {
  return (
    <Suspense>
      <Request params={params} />
    </Suspense>
  );
}
