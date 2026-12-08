import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { suggestions } from "@/db/schema";

export const maxSuggestions = 20;

export const getOrgSuggestions = (orgId: string, kind: "category" | "port") =>
  getDb()
    .select({ id: suggestions.id, name: suggestions.name, status: suggestions.status, reason: suggestions.decisionReason })
    .from(suggestions)
    .where(and(eq(suggestions.orgId, orgId), eq(suggestions.kind, kind)))
    .orderBy(asc(suggestions.createdAt));

export const slugify = (name: string) =>
  name
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
