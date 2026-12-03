import { sql, type AnyColumn } from "drizzle-orm";
import { categories, supplierCategories } from "@/db/schema";

// The category with this slug needs details on a request.
export const otherSlug = "other";
export const otherDetailsMin = 20;

// Tree order: top level by sort_order, each parent followed by its children.
export const categoryOrder = [
  sql`coalesce((select p.sort_order from categories p where p.id = ${categories.parentId}), ${categories.sortOrder})`,
  sql`${categories.parentId} is not null`,
  sql`${categories.sortOrder}`,
  sql`${categories.name}`,
];

// A category includes its sub-categories: a supplier in a child covers a request or filter on the parent.
export const coversCategory = (categoryId: string | AnyColumn) =>
  sql`${supplierCategories.categoryId} in (select c.id from categories c where c.id = ${categoryId} or c.parent_id = ${categoryId})`;

// Indented in lists where a sub-category sits under its parent.
export const categoryLabel = (c: { name: string; parentId: string | null }) =>
  c.parentId ? `    ${c.name}` : c.name;
