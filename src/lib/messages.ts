import "server-only";
import { and, asc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { messages, orgs, rfqs, supplierProfiles } from "@/db/schema";
import { getApprovedSupplier, getBuyer, getBuyerRfq, getSupplierRfq } from "./rfq";

export type Thread = {
  rfqId: string;
  rfqTitle: string;
  supplierOrgId: string;
  // The organisation of the signed-in user.
  orgId: string;
  side: "buyer" | "supplier";
};

// Suppliers a buyer may message about a request: those invited, quoting or already in a thread.
export async function getThreadSuppliers(buyerOrgId: string, rfqId: string, userId: string | null) {
  const { rows } = await getDb().execute<{ org_id: string; name: string; unread: number }>(sql`
    select o.id as org_id, o.name,
      (select count(*)::int from messages m
        where m.rfq_id = r.id and m.supplier_org_id = o.id and m.sender_org_id <> r.buyer_org_id
          and m.created_at > coalesce((select t.last_read_at from thread_reads t
            where t.user_id = ${userId}::uuid and t.rfq_id = r.id and t.supplier_org_id = o.id), '-infinity')
      ) as unread
    from rfqs r
    join orgs o on o.id in (
      select supplier_org_id from rfq_invites where rfq_id = r.id
      union select supplier_org_id from quotes where rfq_id = r.id
      union select supplier_org_id from messages where rfq_id = r.id)
    join supplier_profiles p on p.org_id = o.id and p.status = 'approved'
    where r.id = ${rfqId} and r.buyer_org_id = ${buyerOrgId} and r.published_at is not null
    order by o.name`);
  return rows;
}

// The one gate for reading and writing a thread. Null for anyone outside its two organisations.
// A supplier passes no supplierOrgId: it can only ever reach its own thread.
export async function getThread(rfqId: string, supplierOrgId?: string): Promise<Thread | null> {
  const buyer = await getBuyer();
  if (buyer) {
    if (!supplierOrgId || !z.uuid().safeParse(supplierOrgId).success) return null;
    const rfq = await getBuyerRfq(buyer.orgId, rfqId);
    if (!rfq) return null;
    const allowed = await getThreadSuppliers(buyer.orgId, rfq.id, null);
    if (!allowed.some((s) => s.org_id === supplierOrgId)) return null;
    return { rfqId: rfq.id, rfqTitle: rfq.title, supplierOrgId, orgId: buyer.orgId, side: "buyer" };
  }
  const supplier = await getApprovedSupplier();
  if (!supplier || (supplierOrgId && supplierOrgId !== supplier.orgId)) return null;
  const rfq = await getSupplierRfq(supplier.orgId, rfqId);
  if (!rfq) return null;
  return { rfqId: rfq.id, rfqTitle: rfq.title, supplierOrgId: supplier.orgId, orgId: supplier.orgId, side: "supplier" };
}

// Call only after getThread, or after the platform admin check.
export const getMessages = (rfqId: string, supplierOrgId: string) =>
  getDb()
    .select({ id: messages.id, senderOrgId: messages.senderOrgId, body: messages.body, createdAt: messages.createdAt })
    .from(messages)
    .where(and(eq(messages.rfqId, rfqId), eq(messages.supplierOrgId, supplierOrgId)))
    .orderBy(asc(messages.createdAt))
    .limit(500);

export async function markRead(userId: string, thread: Thread, lastMessageId: string) {
  await getDb().execute(sql`
    insert into thread_reads (user_id, rfq_id, supplier_org_id, last_read_at)
    select ${userId}::uuid, rfq_id, supplier_org_id, created_at from messages
    where id = ${lastMessageId} and rfq_id = ${thread.rfqId} and supplier_org_id = ${thread.supplierOrgId}
    on conflict (user_id, rfq_id, supplier_org_id)
    do update set last_read_at = greatest(thread_reads.last_read_at, excluded.last_read_at), updated_at = now()`);
}

// The buyer's name, shown to a supplier only once the buyer has written in their thread.
export async function getBuyerNameForSupplier(rfqId: string, supplierOrgId: string) {
  const [row] = await getDb()
    .select({ name: orgs.name })
    .from(rfqs)
    .innerJoin(orgs, eq(orgs.id, rfqs.buyerOrgId))
    .where(
      and(
        eq(rfqs.id, rfqId),
        sql`exists (select 1 from ${messages} where ${messages.rfqId} = ${rfqs.id}
          and ${messages.supplierOrgId} = ${supplierOrgId} and ${messages.senderOrgId} = ${rfqs.buyerOrgId})`,
      ),
    );
  return row?.name ?? null;
}

// Unread messages from the other side, per request.
export async function getUnread(userId: string, orgId: string, side: "buyer" | "supplier") {
  const mine =
    side === "buyer"
      ? sql`r.buyer_org_id = ${orgId}`
      : sql`m.supplier_org_id = ${orgId}
          and exists (select 1 from ${supplierProfiles} where ${supplierProfiles.orgId} = ${orgId}
            and ${supplierProfiles.status} = 'approved')`;
  const { rows } = await getDb().execute<{ rfq_id: string; n: number }>(sql`
    select m.rfq_id, count(*)::int as n
    from messages m
    join rfqs r on r.id = m.rfq_id
    left join thread_reads t
      on t.user_id = ${userId} and t.rfq_id = m.rfq_id and t.supplier_org_id = m.supplier_org_id
    where ${mine} and m.sender_org_id <> ${orgId} and m.created_at > coalesce(t.last_read_at, '-infinity')
    group by m.rfq_id`);
  return new Map(rows.map((r) => [r.rfq_id, r.n]));
}

export const unreadTotal = (unread: Map<string, number>) => [...unread.values()].reduce((a, b) => a + b, 0);

// Used by the admin pages only.
export async function listThreads() {
  const { rows } = await getDb().execute<{
    rfq_id: string;
    supplier_org_id: string;
    title: string;
    buyer: string;
    supplier: string;
    n: number;
  }>(sql`
    select m.rfq_id, m.supplier_org_id, r.title, b.name as buyer, s.name as supplier, count(*)::int as n
    from messages m
    join rfqs r on r.id = m.rfq_id
    join orgs b on b.id = r.buyer_org_id
    join orgs s on s.id = m.supplier_org_id
    group by m.rfq_id, m.supplier_org_id, r.title, b.name, s.name
    order by max(m.created_at) desc
    limit 50`);
  return rows;
}
