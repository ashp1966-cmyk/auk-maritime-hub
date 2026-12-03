import "server-only";
import { auth } from "@clerk/nextjs/server";
import { and, desc, eq, or, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { categories, messages, quotes, rfqInvites, rfqs, supplierCategories, supplierProfiles, users } from "@/db/schema";
import { syncUser } from "./auth";
import { coversCategory } from "./categories";
import { syncActiveOrg } from "./org";
import { countryKey, portKey } from "./ports";

const isUuid = (value: string) => z.uuid().safeParse(value).success;

// The gate for every buyer page and action: member of an active buyer organisation.
export async function getBuyer() {
  const { userId } = await auth();
  if (!userId) return null;
  const org = await syncActiveOrg();
  if (!org?.id || org.type !== "buyer") return null;
  return { orgId: org.id, name: org.name, isOrgAdmin: org.isOrgAdmin };
}

// The gate for every supplier request page: member of an active, approved supplier organisation.
export async function getApprovedSupplier() {
  const { userId } = await auth();
  if (!userId) return null;
  const org = await syncActiveOrg();
  if (!org?.id || org.type !== "supplier") return null;
  const [profile] = await getDb()
    .select()
    .from(supplierProfiles)
    .where(and(eq(supplierProfiles.orgId, org.id), eq(supplierProfiles.status, "approved")));
  return profile ? { orgId: org.id, profile } : null;
}

// users.id of the signed-in user, for the audit log.
export async function getActorId() {
  const user = await syncUser();
  if (!user) return null;
  const [row] = await getDb().select({ id: users.id }).from(users).where(eq(users.clerkUserId, user.id));
  return row?.id ?? null;
}

const columns = {
  id: rfqs.id,
  categoryId: rfqs.categoryId,
  category: categories.name,
  title: rfqs.title,
  details: rfqs.details,
  country: rfqs.country,
  port: rfqs.port,
  deadline: rfqs.deadline,
  visibility: rfqs.visibility,
  status: rfqs.status,
};

const fromRfqs = () => getDb().select(columns).from(rfqs).innerJoin(categories, eq(categories.id, rfqs.categoryId));

export const getBuyerRfqs = (buyerOrgId: string) =>
  fromRfqs().where(eq(rfqs.buyerOrgId, buyerOrgId)).orderBy(desc(rfqs.createdAt));

export async function getBuyerRfq(buyerOrgId: string, id: string) {
  if (!isUuid(id)) return null;
  const [row] = await fromRfqs().where(and(eq(rfqs.id, id), eq(rfqs.buyerOrgId, buyerOrgId)));
  return row ?? null;
}

// What an approved supplier may see. Never drafts or anything that was not published.
// Invited, or already quoted or messaged: any published RFQ.
// Otherwise: open visibility, still open and in date, in one of its categories.
export function visibleTo(supplierOrgId: string) {
  const invited = sql`exists (select 1 from ${rfqInvites} where ${rfqInvites.rfqId} = ${rfqs.id} and ${rfqInvites.supplierOrgId} = ${supplierOrgId})`;
  const inCategory = sql`exists (select 1 from ${supplierCategories} where ${coversCategory(rfqs.categoryId)} and ${supplierCategories.orgId} = ${supplierOrgId})`;
  const quoted = sql`exists (select 1 from ${quotes} where ${quotes.rfqId} = ${rfqs.id} and ${quotes.supplierOrgId} = ${supplierOrgId})`;
  const messaged = sql`exists (select 1 from ${messages} where ${messages.rfqId} = ${rfqs.id} and ${messages.supplierOrgId} = ${supplierOrgId})`;
  return and(
    sql`${rfqs.publishedAt} is not null and ${rfqs.status} <> 'draft'`,
    or(
      invited,
      quoted,
      messaged,
      and(eq(rfqs.visibility, "open"), eq(rfqs.status, "open"), sql`${rfqs.deadline} > now()`, inCategory),
    ),
  );
}

export const getSupplierRfqs = (supplierOrgId: string) =>
  fromRfqs().where(visibleTo(supplierOrgId)).orderBy(desc(rfqs.publishedAt)).limit(200);

export async function getSupplierRfq(supplierOrgId: string, id: string) {
  if (!isUuid(id)) return null;
  const [row] = await fromRfqs().where(and(eq(rfqs.id, id), visibleTo(supplierOrgId)));
  return row ?? null;
}

export function matchesCoverage(
  rfq: { country: string | null; port: string | null },
  profile: { countries: string[]; ports: string[] },
) {
  const has = (list: string[], value: string | null, key: (text: string) => string) =>
    !!value && list.some((item) => key(item) === key(value));
  return has(profile.countries, rfq.country, countryKey) || has(profile.ports, rfq.port, portKey);
}
