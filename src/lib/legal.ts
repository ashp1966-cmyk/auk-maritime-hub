import "server-only";
import { sql } from "drizzle-orm";
import { getDb } from "@/db";

// The version of the wording in src/app/content-legal.ts. Changing it asks users to accept again.
export const legalVersion = "2026-12-04";

export const legalDocuments = ["terms_privacy", "supplier_documents", "public_listing"] as const;
export type LegalDocumentKey = (typeof legalDocuments)[number];

async function accepted(clerkUserId: string) {
  const { rows } = await getDb().execute<{ document: LegalDocumentKey; current: boolean }>(sql`
    select a.document, bool_or(a.version = ${legalVersion}) as current
    from legal_acceptances a join users u on u.id = a.user_id
    where u.clerk_user_id = ${clerkUserId}
    group by a.document`);
  return new Map(rows.map((r) => [r.document, r.current]));
}

export async function hasAccepted(clerkUserId: string, document: LegalDocumentKey) {
  return (await accepted(clerkUserId)).get(document) === true;
}

// What the user must accept before going on: the terms, and anything accepted earlier in an older version.
export async function pendingDocuments(clerkUserId: string) {
  const mine = await accepted(clerkUserId);
  return legalDocuments.filter((d) => (d === "terms_privacy" ? mine.get(d) !== true : mine.get(d) === false));
}

export const isCleared = async (clerkUserId: string) => (await pendingDocuments(clerkUserId)).length === 0;

// One statement, so the acceptance and its audit entry are written together.
export const acceptanceStatement = (clerkUserId: string, document: LegalDocumentKey) => sql`
  with added as (
    insert into legal_acceptances (user_id, document, version)
    select id, ${document}::text, ${legalVersion}::text from users where clerk_user_id = ${clerkUserId}
    returning id, user_id
  )
  insert into audit_log (actor_user_id, action, entity, entity_id, meta)
  select user_id, 'legal.accept', 'legal_acceptance', id,
    jsonb_build_object('document', ${document}::text, 'version', ${legalVersion}::text)
  from added`;
