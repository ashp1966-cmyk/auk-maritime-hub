import { auth } from "@clerk/nextjs/server";
import { and, asc, eq, sql } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ActionForm } from "@/components/action-form";
import { RfqDetails } from "@/components/rfq-details";
import { SimplePage } from "@/components/simple-page";
import { StatusBadge } from "@/components/status-badge";
import { buttonDestructive, buttonPrimary, buttonSecondary, card } from "@/components/ui";
import { getDb } from "@/db";
import { orgs, rfqInvites, supplierCategories, supplierProfiles } from "@/db/schema";
import { formatDate } from "@/lib/documents";
import { getBuyer, getBuyerRfq } from "@/lib/rfq";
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
    .from(supplierCategories)
    .innerJoin(supplierProfiles, eq(supplierProfiles.orgId, supplierCategories.orgId))
    .where(and(eq(supplierCategories.categoryId, categoryId), eq(supplierProfiles.status, "approved")));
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
