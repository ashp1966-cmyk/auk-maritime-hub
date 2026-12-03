import "server-only";
import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { categories, supplierCategories, verificationDocs } from "@/db/schema";
import { categoryOrder } from "./categories";

export const getDocs = (orgId: string) =>
  getDb()
    .select()
    .from(verificationDocs)
    .where(eq(verificationDocs.orgId, orgId))
    .orderBy(asc(verificationDocs.docType), asc(verificationDocs.createdAt));

// Every category, in tree order.
export const getServiceCategories = () =>
  getDb()
    .select({ id: categories.id, slug: categories.slug, name: categories.name, parentId: categories.parentId })
    .from(categories)
    .orderBy(...categoryOrder);

export const getSupplierCategories = (orgId: string) =>
  getDb()
    .select({ id: categories.id, name: categories.name })
    .from(supplierCategories)
    .innerJoin(categories, eq(categories.id, supplierCategories.categoryId))
    .where(eq(supplierCategories.orgId, orgId))
    .orderBy(...categoryOrder);
