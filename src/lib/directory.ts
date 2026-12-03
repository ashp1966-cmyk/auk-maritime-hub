import "server-only";
import { and, asc, eq, inArray, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { categories, orgs, supplierCategories, supplierProfiles } from "@/db/schema";
import { categoryOrder, coversCategory } from "./categories";
import { allPorts, countries, countryKey, normaliseCountry, normalisePort, portKey } from "./ports";

// Everything here is public. Select business fields only: never documents, review notes or contacts.
export const pageSize = 20;

const text = z.string().trim().max(100).catch("");
export const filterSchema = z.object({
  q: text,
  category: z.union([z.literal(""), z.uuid()]).catch(""),
  country: text,
  port: text,
  tier: z.enum(["", "listed", "verified", "auk_verified"]).catch(""),
  page: z.coerce.number().int().min(1).max(10000).catch(1),
});
export type Filters = z.infer<typeof filterSchema>;

// Summaries are free text, so strip anything that looks like an email address or phone number.
export function redactContacts(value: string | null) {
  return (value ?? "")
    .replace(/[^\s@<>()]+@[^\s@<>()]+\.[^\s@<>()]+/g, "[removed]")
    .replace(/\+?\(?\d[\d ().-]{7,}\d/g, (m) => (m.replace(/\D/g, "").length >= 9 ? "[removed]" : m));
}

const approved = and(eq(supplierProfiles.status, "approved"), eq(orgs.type, "supplier")) as SQL;

type PlaceField = "countries" | "ports";

const places = {
  countries: { key: countryKey, normalise: normaliseCountry, register: countries.map((c) => c.name) },
  ports: { key: portKey, normalise: normalisePort, register: allPorts.map((p) => p.name) },
};

// Distinct values stored by approved suppliers, as typed.
async function usedPlaces(field: PlaceField) {
  const { rows } = await getDb().execute<{ item: string }>(sql`
    select distinct item
    from ${supplierProfiles}, unnest(${supplierProfiles[field]}) as item
    where ${supplierProfiles.status} = 'approved'
    order by item`);
  return rows.map((r) => r.item);
}

// Matches every stored spelling of the chosen place.
async function inList(field: PlaceField, value: string) {
  const { key } = places[field];
  const spellings = (await usedPlaces(field)).filter((item) => key(item) === key(value));
  if (!spellings.length) return sql`false`;
  return sql`exists (select 1 from unnest(${supplierProfiles[field]}) as item where item in ${spellings})`;
}

const columns = {
  id: supplierProfiles.id,
  orgId: supplierProfiles.orgId,
  name: orgs.name,
  summary: supplierProfiles.summary,
  website: supplierProfiles.website,
  countries: supplierProfiles.countries,
  ports: supplierProfiles.ports,
  tier: supplierProfiles.tier,
};

const fromSuppliers = () =>
  getDb().select(columns).from(supplierProfiles).innerJoin(orgs, eq(orgs.id, supplierProfiles.orgId));

export async function searchSuppliers({ q, category, country, port, tier, page }: Filters) {
  const where: SQL[] = [approved];
  if (category) {
    where.push(
      sql`exists (select 1 from ${supplierCategories} where ${supplierCategories.orgId} = ${supplierProfiles.orgId} and ${coversCategory(category)})`,
    );
  }
  if (country) where.push(await inList("countries", country));
  if (port) where.push(await inList("ports", port));
  if (tier) where.push(eq(supplierProfiles.tier, tier));

  const order: SQL[] = [];
  if (q) {
    // Full-text for words, pg_trgm for partial words and small typos.
    const like = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
    const document = sql`to_tsvector('english', ${orgs.name} || ' ' || coalesce(${supplierProfiles.summary}, ''))`;
    const query = sql`websearch_to_tsquery('english', ${q})`;
    where.push(
      sql`(${document} @@ ${query} or ${orgs.name} ilike ${like} or ${supplierProfiles.summary} ilike ${like} or ${q} <% ${orgs.name})`,
    );
    order.push(sql`ts_rank(${document}, ${query}) + word_similarity(${q}, ${orgs.name}) desc`);
  }

  const [rows, [{ total }]] = await Promise.all([
    fromSuppliers()
      .where(and(...where))
      .orderBy(...order, asc(orgs.name), asc(supplierProfiles.id))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    getDb()
      .select({ total: sql<number>`count(*)`.mapWith(Number) })
      .from(supplierProfiles)
      .innerJoin(orgs, eq(orgs.id, supplierProfiles.orgId))
      .where(and(...where)),
  ]);
  return { rows, total };
}

export async function getPublicSupplier(id: string) {
  if (!z.uuid().safeParse(id).success) return null;
  const [row] = await fromSuppliers().where(and(approved, eq(supplierProfiles.id, id)));
  return row ?? null;
}

// Filter options: the register plus whatever suppliers have typed, one entry per place.
export async function getPlaces(field: PlaceField) {
  const { key, normalise, register } = places[field];
  const options = new Map<string, string>();
  for (const item of [...register, ...(await usedPlaces(field)).map(normalise)]) {
    if (item && !options.has(key(item))) options.set(key(item), item);
  }
  return [...options.values()].sort((a, b) => a.localeCompare(b, "en"));
}

export const getApprovedSupplierOptions = () =>
  getDb()
    .select({ orgId: supplierProfiles.orgId, name: orgs.name })
    .from(supplierProfiles)
    .innerJoin(orgs, eq(orgs.id, supplierProfiles.orgId))
    .where(approved)
    .orderBy(asc(orgs.name));

export async function getCategoryNames(orgIds: string[]) {
  if (!orgIds.length) return [];
  return getDb()
    .select({ orgId: supplierCategories.orgId, id: categories.id, name: categories.name })
    .from(supplierCategories)
    .innerJoin(categories, eq(categories.id, supplierCategories.categoryId))
    .where(inArray(supplierCategories.orgId, orgIds))
    .orderBy(...categoryOrder);
}

export const getSitemapSuppliers = () =>
  getDb()
    .select({ id: supplierProfiles.id, updatedAt: supplierProfiles.updatedAt })
    .from(supplierProfiles)
    .innerJoin(orgs, eq(orgs.id, supplierProfiles.orgId))
    .where(approved)
    .limit(45000);
