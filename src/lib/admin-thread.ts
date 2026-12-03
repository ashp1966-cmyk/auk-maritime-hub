import "server-only";
import { auth, currentUser } from "@clerk/nextjs/server";
import { eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { auditLog, orgs, rfqs } from "@/db/schema";
import { isPlatformAdmin } from "./auth";
import { getMessages } from "./messages";
import { getActorId } from "./rfq";

// Read-only access for the platform admin. Every view is recorded before anything is returned.
export async function readThreadAsAdmin(rfqId: string, supplierOrgId: string) {
  const { userId } = await auth();
  if (!userId || !isPlatformAdmin(await currentUser())) return null;
  if (!z.uuid().safeParse(rfqId).success || !z.uuid().safeParse(supplierOrgId).success) return null;
  const actorUserId = await getActorId();
  if (!actorUserId) return null;

  const messages = await getMessages(rfqId, supplierOrgId);
  if (!messages.length) return null;
  const db = getDb();
  const [rfq] = await db.select({ title: rfqs.title, buyerOrgId: rfqs.buyerOrgId }).from(rfqs).where(eq(rfqs.id, rfqId));
  const names = await db
    .select({ id: orgs.id, name: orgs.name })
    .from(orgs)
    .where(inArray(orgs.id, [rfq.buyerOrgId, supplierOrgId]));
  await db
    .insert(auditLog)
    .values({ actorUserId, action: "thread.admin_view", entity: "rfq", entityId: rfqId, meta: { supplierOrgId } });
  return { title: rfq.title, messages, names: new Map(names.map((n) => [n.id, n.name])) };
}
