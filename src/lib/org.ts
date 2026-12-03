import "server-only";
import { auth, clerkClient } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { orgs, supplierProfiles } from "@/db/schema";
import { isCleared } from "./legal";

// Upserts the active Clerk organisation. Returns null when there is none.
export async function syncActiveOrg() {
  const { orgId, orgRole } = await auth();
  if (!orgId) return null;

  const clerkOrg = await (await clerkClient()).organizations.getOrganization({ organizationId: orgId });
  const role = clerkOrg.publicMetadata?.role;
  const type: "buyer" | "supplier" | null = role === "buyer" || role === "supplier" ? role : null;
  const isOrgAdmin = orgRole === "org:admin";
  if (!type) return { name: clerkOrg.name, type, isOrgAdmin, id: null };

  const db = getDb();
  const values = { type, name: clerkOrg.name };
  const [row] = await db
    .insert(orgs)
    .values({ clerkOrgId: orgId, ...values })
    .onConflictDoUpdate({ target: orgs.clerkOrgId, set: { ...values, updatedAt: new Date() } })
    .returning({ id: orgs.id });
  if (type === "supplier") {
    await db.insert(supplierProfiles).values({ orgId: row.id, status: "draft" }).onConflictDoNothing();
  }
  return { name: clerkOrg.name, type, isOrgAdmin, id: row.id };
}

// The gate for every onboarding page, route and action: admin of an active supplier organisation.
export async function getSupplierAdmin() {
  const { userId } = await auth();
  if (!userId || !(await isCleared(userId))) return null;
  const org = await syncActiveOrg();
  if (!org?.id || org.type !== "supplier" || !org.isOrgAdmin) return null;

  const [profile] = await getDb().select().from(supplierProfiles).where(eq(supplierProfiles.orgId, org.id));
  return profile ? { org: { id: org.id, name: org.name }, profile } : null;
}
