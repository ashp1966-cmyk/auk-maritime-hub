import "server-only";
import { and, asc, desc, eq, getTableColumns, inArray } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { orgs, quoteRevisions, quotes, rfqs } from "@/db/schema";

// Every query is scoped to one organisation: a supplier to its own quote, a buyer to its own requests.

export async function getOwnQuote(supplierOrgId: string, rfqId: string) {
  const [row] = await getDb()
    .select()
    .from(quotes)
    .where(and(eq(quotes.rfqId, rfqId), eq(quotes.supplierOrgId, supplierOrgId)));
  return row ?? null;
}

export const getOwnQuoteStatuses = async (supplierOrgId: string, rfqIds: string[]) =>
  rfqIds.length
    ? getDb()
        .select({ rfqId: quotes.rfqId, status: quotes.status })
        .from(quotes)
        .where(and(eq(quotes.supplierOrgId, supplierOrgId), inArray(quotes.rfqId, rfqIds)))
    : [];

const buyerQuotes = () =>
  getDb()
    .select({ ...getTableColumns(quotes), supplier: orgs.name })
    .from(quotes)
    .innerJoin(rfqs, eq(rfqs.id, quotes.rfqId))
    .innerJoin(orgs, eq(orgs.id, quotes.supplierOrgId));

export const getBuyerQuotes = (buyerOrgId: string, rfqId: string) =>
  buyerQuotes()
    .where(and(eq(quotes.rfqId, rfqId), eq(rfqs.buyerOrgId, buyerOrgId)))
    .orderBy(desc(quotes.submittedAt));

export async function getBuyerQuote(buyerOrgId: string, rfqId: string, quoteId: string) {
  if (!z.uuid().safeParse(quoteId).success) return null;
  const [row] = await buyerQuotes().where(
    and(eq(quotes.id, quoteId), eq(quotes.rfqId, rfqId), eq(rfqs.buyerOrgId, buyerOrgId)),
  );
  return row ?? null;
}

// Call only with a quote id that one of the functions above has returned.
export const getRevisions = (quoteId: string) =>
  getDb().select().from(quoteRevisions).where(eq(quoteRevisions.quoteId, quoteId)).orderBy(asc(quoteRevisions.revision));
