import "server-only";
import { asc, eq, or } from "drizzle-orm";
import { getDb } from "@/db";
import { categories, supplierCategories, verificationDocs } from "@/db/schema";

export const getDocs = (orgId: string) =>
  getDb()
    .select()
    .from(verificationDocs)
    .where(eq(verificationDocs.orgId, orgId))
    .orderBy(asc(verificationDocs.docType), asc(verificationDocs.createdAt));

// Inspections sub-categories, plus Training at top level only.
export async function getServiceCategories() {
  const db = getDb();
  const [inspections] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(eq(categories.slug, "inspections"));
  const training = eq(categories.slug, "training");
  return db
    .select({ id: categories.id, name: categories.name })
    .from(categories)
    .where(inspections ? or(eq(categories.parentId, inspections.id), training) : training)
    .orderBy(asc(categories.name));
}

export const getSupplierCategories = (orgId: string) =>
  getDb()
    .select({ id: categories.id, name: categories.name })
    .from(supplierCategories)
    .innerJoin(categories, eq(categories.id, supplierCategories.categoryId))
    .where(eq(supplierCategories.orgId, orgId))
    .orderBy(asc(categories.name));
