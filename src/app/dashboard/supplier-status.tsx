import { eq } from "drizzle-orm";
import Link from "next/link";
import { DocumentList } from "@/components/document-list";
import { StatusBadge } from "@/components/status-badge";
import { card } from "@/components/ui";
import { getDb } from "@/db";
import { supplierProfiles } from "@/db/schema";
import { Unread } from "@/components/unread";
import { tiers } from "@/lib/documents";
import { getUnread, unreadTotal } from "@/lib/messages";
import { getActorId } from "@/lib/rfq";
import { getDocs } from "@/lib/supplier-data";

// orgId must come from syncActiveOrg, never from the request.
export async function SupplierStatus({ orgId, children }: { orgId: string; children: React.ReactNode }) {
  const [[profile], docs] = await Promise.all([
    getDb().select().from(supplierProfiles).where(eq(supplierProfiles.orgId, orgId)),
    getDocs(orgId),
  ]);
  if (!profile) return null;
  const userId = await getActorId();
  const unread = userId ? await getUnread(userId, orgId, "supplier") : new Map<string, number>();

  return (
    <section className={`${card} grid max-w-xl gap-3 p-6`}>
      <h2 className="text-xl font-bold text-ink">Supplier onboarding</h2>
      <p className="flex items-center gap-3">
        Status <StatusBadge status={profile.status} />
      </p>
      <p>Tier: {profile.status === "approved" ? tiers[profile.tier] : "Not set"}</p>
      {profile.status === "rejected" && profile.decisionReason && (
        <p className="text-danger">Reason: {profile.decisionReason}</p>
      )}
      {children}
      {profile.status === "approved" && (
        <p className="flex flex-wrap gap-4">
          <Link href="/supplier/requests" className="text-sea underline">
            Requests
          </Link>
          <Unread count={unreadTotal(unread)} />
          <Link href={`/suppliers/${profile.id}`} className="text-sea underline">
            Public profile
          </Link>
        </p>
      )}
      <h3 className="font-bold text-ink">Documents</h3>
      <DocumentList docs={docs} />
    </section>
  );
}
