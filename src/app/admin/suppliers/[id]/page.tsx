import { auth, currentUser } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { ActionForm } from "@/components/action-form";
import { DocumentList } from "@/components/document-list";
import { ProfileDetails } from "@/components/profile-details";
import { SimplePage } from "@/components/simple-page";
import { StatusBadge } from "@/components/status-badge";
import { buttonDestructive, buttonPrimary, buttonSecondary, card, field } from "@/components/ui";
import { getDb } from "@/db";
import { orgs, supplierProfiles } from "@/db/schema";
import { isPlatformAdmin } from "@/lib/auth";
import { formatDate, tiers } from "@/lib/documents";
import { getDocs, getSupplierCategories } from "@/lib/supplier-data";
import { decideDocument, decideProfile } from "../../actions";

export const metadata: Metadata = { robots: { index: false } };

const section = `${card} grid max-w-2xl gap-4 p-6`;
const heading = "text-xl font-bold text-ink";

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  await auth.protect();
  if (!isPlatformAdmin(await currentUser())) notFound();
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();

  const [row] = await getDb()
    .select({ profile: supplierProfiles, name: orgs.name })
    .from(supplierProfiles)
    .innerJoin(orgs, eq(orgs.id, supplierProfiles.orgId))
    .where(eq(supplierProfiles.id, id.data));
  // Drafts have not been submitted, so there is no consent to look at them.
  if (!row || row.profile.status === "draft") notFound();

  const { profile, name } = row;
  const [docs, categories] = await Promise.all([getDocs(profile.orgId), getSupplierCategories(profile.orgId)]);

  return (
    <SimplePage title={name}>
      <p className="flex flex-wrap items-center gap-3">
        <StatusBadge status={profile.status} />
        {profile.status === "approved" && <span>Tier: {tiers[profile.tier]}</span>}
        <Link href="/admin" className="text-sea underline">
          Back to queue
        </Link>
      </p>
      <p className="text-sm text-text-2">
        Submitted {formatDate(profile.submittedAt)}. Consent given{" "}
        {profile.consentAt ? `${profile.consentAt.toISOString().slice(0, 16).replace("T", " ")} UTC` : "not recorded"}.
      </p>

      <section className={section}>
        <h2 className={heading}>Profile</h2>
        <ProfileDetails profile={profile} categories={categories} />
      </section>

      <section className={section}>
        <h2 className={heading}>Documents</h2>
        <DocumentList
          docs={docs}
          actions={(doc) => (
            <ActionForm action={decideDocument}>
              <input type="hidden" name="id" value={doc.id} />
              <label className="grid gap-1 text-sm font-semibold">
                Expiry date (optional)
                <input name="expiresAt" type="date" defaultValue={formatDate(doc.expiresAt)} className={field} />
              </label>
              <label className="grid gap-1 text-sm font-semibold">
                Reason (needed to reject; no personal details)
                <input name="reason" maxLength={500} defaultValue={doc.rejectionReason ?? ""} className={field} />
              </label>
              <div className="flex gap-3">
                <button type="submit" name="decision" value="accept" className={buttonSecondary}>
                  Accept
                </button>
                <button type="submit" name="decision" value="reject" className={buttonDestructive}>
                  Reject
                </button>
              </div>
            </ActionForm>
          )}
        />
      </section>

      <section className={section}>
        <h2 className={heading}>Profile decision</h2>
        <ActionForm action={decideProfile}>
          <input type="hidden" name="id" value={profile.id} />
          <label className="grid gap-1 text-sm font-semibold">
            Tier (applies on approval)
            <select name="tier" defaultValue={profile.tier} className={field}>
              {Object.entries(tiers).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-sm font-semibold">
            Reason (needed to reject; shown to the supplier; no personal details)
            <textarea name="reason" rows={3} maxLength={500} defaultValue={profile.decisionReason ?? ""} className={field} />
          </label>
          <div className="flex gap-3">
            <button type="submit" name="decision" value="approve" className={buttonPrimary}>
              Approve
            </button>
            <button type="submit" name="decision" value="reject" className={buttonDestructive}>
              Reject
            </button>
          </div>
        </ActionForm>
      </section>
    </SimplePage>
  );
}

export default function Page({ params }: PageProps<"/admin/suppliers/[id]">) {
  return (
    <Suspense>
      <Detail params={params} />
    </Suspense>
  );
}
