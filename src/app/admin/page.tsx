import { auth, currentUser } from "@clerk/nextjs/server";
import { count, desc, eq, sql } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SimplePage } from "@/components/simple-page";
import { card } from "@/components/ui";
import { getDb } from "@/db";
import { orgs, supplierProfiles, verificationDocs } from "@/db/schema";
import { isPlatformAdmin, syncUser } from "@/lib/auth";
import { formatDate, profileStatuses } from "@/lib/documents";
import { listThreads } from "@/lib/messages";

export const metadata: Metadata = { robots: { index: false } };

// The heading sits inside the check so that non-admins see only the not-found page.
async function Admin() {
  await auth.protect();
  if (!isPlatformAdmin(await currentUser())) notFound();
  await syncUser();

  const db = getDb();
  const threads = await listThreads();
  const [totals, queue] = await Promise.all([
    db.select({ status: supplierProfiles.status, n: count() }).from(supplierProfiles).groupBy(supplierProfiles.status),
    db
      .select({
        id: supplierProfiles.id,
        name: orgs.name,
        submittedAt: supplierProfiles.submittedAt,
        documents: count(verificationDocs.id),
        unreviewed: sql<number>`count(*) filter (where ${verificationDocs.status} = 'pending')`.mapWith(Number),
      })
      .from(supplierProfiles)
      .innerJoin(orgs, eq(orgs.id, supplierProfiles.orgId))
      .leftJoin(verificationDocs, eq(verificationDocs.orgId, supplierProfiles.orgId))
      .where(eq(supplierProfiles.status, "pending"))
      .groupBy(supplierProfiles.id, orgs.name)
      .orderBy(desc(supplierProfiles.submittedAt)),
  ]);

  return (
    <SimplePage title="Admin">
      <ul className="flex flex-wrap gap-x-6 gap-y-1">
        {Object.entries(profileStatuses).map(([status, label]) => (
          <li key={status}>
            {label}: <strong>{totals.find((t) => t.status === status)?.n ?? 0}</strong>
          </li>
        ))}
      </ul>
      <section className={`${card} grid gap-3 p-6`}>
        <h2 className="text-xl font-bold text-ink">Pending supplier profiles</h2>
        {queue.length === 0 ? (
          <p className="text-text-2">Nothing to review.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-border text-sm">
                  <th className="py-2 pr-4">Organisation</th>
                  <th className="py-2 pr-4">Submitted</th>
                  <th className="py-2 pr-4 text-right">Documents</th>
                  <th className="py-2 text-right">To review</th>
                </tr>
              </thead>
              <tbody>
                {queue.map((row) => (
                  <tr key={row.id} className="border-b border-border">
                    <td className="py-2 pr-4">
                      <Link href={`/admin/suppliers/${row.id}`} className="text-sea underline">
                        {row.name}
                      </Link>
                    </td>
                    <td className="py-2 pr-4">{formatDate(row.submittedAt)}</td>
                    <td className="py-2 pr-4 text-right">{row.documents}</td>
                    <td className="py-2 text-right">{row.unreviewed}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <section className={`${card} grid gap-3 p-6`}>
        <h2 className="text-xl font-bold text-ink">Message threads</h2>
        <p className="text-sm text-text-2">Read only. Opening a thread is recorded.</p>
        {threads.length === 0 && <p className="text-text-2">No messages yet.</p>}
        <ul className="grid gap-1">
          {threads.map((t) => (
            <li key={`${t.rfq_id}-${t.supplier_org_id}`}>
              <Link
                href={`/admin/threads/${t.rfq_id}/${t.supplier_org_id}`}
                prefetch={false}
                className="text-sea underline"
              >
                {t.title}
              </Link>{" "}
              ({t.buyer} and {t.supplier}, {t.n})
            </li>
          ))}
        </ul>
      </section>
    </SimplePage>
  );
}

export default function Page() {
  return (
    <Suspense>
      <Admin />
    </Suspense>
  );
}
