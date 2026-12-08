"use server";

import { auth, currentUser } from "@clerk/nextjs/server";
import { and, eq, sql } from "drizzle-orm";
import { refresh } from "next/cache";
import { z } from "zod";
import type { ActionState } from "@/components/action-form";
import { getDb } from "@/db";
import { auditLog, categories, suggestions, supplierCategories, supplierProfiles, users, verificationDocs } from "@/db/schema";
import { isPlatformAdmin, syncUser } from "@/lib/auth";
import { isCleared } from "@/lib/legal";
import { normalisePort, portKey } from "@/lib/ports";
import { slugify } from "@/lib/suggestions";

const notAllowed = { error: "This action is not allowed." };

// Returns the admin's users.id for the audit log, or null for anyone else.
async function adminId() {
  const { userId } = await auth();
  if (!userId || !isPlatformAdmin(await currentUser()) || !(await isCleared(userId))) return null;
  await syncUser();
  const [row] = await getDb().select({ id: users.id }).from(users).where(eq(users.clerkUserId, userId));
  return row?.id ?? null;
}

const reason = z.string().trim().max(500, "Keep the reason under 500 characters.");
const needsReason = (v: { decision: string; reason: string }) => v.decision !== "reject" || v.reason.length > 0;
const reasonMessage = { error: "Give a reason for rejecting." };

const documentSchema = z
  .object({
    id: z.uuid(),
    decision: z.enum(["accept", "reject"]),
    reason,
    expiresAt: z.union([z.literal(""), z.iso.date()]),
  })
  .refine(needsReason, reasonMessage);

export async function decideDocument(_: ActionState, form: FormData): Promise<ActionState> {
  const actorUserId = await adminId();
  if (!actorUserId) return notAllowed;
  const parsed = documentSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { id, decision, expiresAt } = parsed.data;

  const db = getDb();
  const [doc] = await db
    .select({ orgId: verificationDocs.orgId, profileStatus: supplierProfiles.status })
    .from(verificationDocs)
    .innerJoin(supplierProfiles, eq(supplierProfiles.orgId, verificationDocs.orgId))
    .where(eq(verificationDocs.id, id));
  // Drafts are still the supplier's own work.
  if (!doc || doc.profileStatus === "draft") return notAllowed;

  const status = decision === "accept" ? "accepted" : "rejected";
  const rejectionReason = decision === "reject" ? parsed.data.reason : null;
  await db.batch([
    db
      .update(verificationDocs)
      .set({
        status,
        rejectionReason,
        reviewedBy: actorUserId,
        reviewedAt: new Date(),
        expiresAt: expiresAt ? new Date(`${expiresAt}T23:59:59Z`) : null,
      })
      .where(eq(verificationDocs.id, id)),
    db.insert(auditLog).values({
      actorUserId,
      action: `document.${status}`,
      entity: "verification_doc",
      entityId: id,
      meta: { orgId: doc.orgId, reason: rejectionReason, expiresAt: expiresAt || null },
    }),
  ]);
  refresh();
  return { ok: `Document ${status}.` };
}

const profileSchema = z
  .object({
    id: z.uuid(),
    decision: z.enum(["approve", "reject"]),
    tier: z.enum(["listed", "verified", "auk_verified"]),
    reason,
  })
  .refine(needsReason, reasonMessage);

export async function decideProfile(_: ActionState, form: FormData): Promise<ActionState> {
  const actorUserId = await adminId();
  if (!actorUserId) return notAllowed;
  const parsed = profileSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { id, decision, tier } = parsed.data;

  const db = getDb();
  const [profile] = await db.select().from(supplierProfiles).where(eq(supplierProfiles.id, id));
  if (!profile || profile.status === "draft") return notAllowed;

  const status = decision === "approve" ? "approved" : "rejected";
  // A rejected profile falls back to the lowest tier.
  const newTier = decision === "approve" ? tier : "listed";
  const decisionReason = parsed.data.reason || null;
  await db.batch([
    db.update(supplierProfiles).set({ status, tier: newTier, decisionReason }).where(eq(supplierProfiles.id, id)),
    db.insert(auditLog).values({
      actorUserId,
      action: `supplier_profile.${status}`,
      entity: "supplier_profile",
      entityId: id,
      meta: { orgId: profile.orgId, tier: newTier, reason: decisionReason },
    }),
  ]);
  refresh();
  return { ok: `Profile ${status}.` };
}

const suggestionSchema = z
  .object({ id: z.uuid(), decision: z.enum(["approve", "reject"]), reason })
  .refine(needsReason, reasonMessage);

// Approving a category adds it to the list and gives it to the supplier. Approving a port adds it to the
// supplier's ports. Rejecting records the reason, which the supplier sees.
export async function decideSuggestion(_: ActionState, form: FormData): Promise<ActionState> {
  const actorUserId = await adminId();
  if (!actorUserId) return notAllowed;
  const parsed = suggestionSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { id, decision } = parsed.data;

  const db = getDb();
  const [item] = await db.select().from(suggestions).where(and(eq(suggestions.id, id), eq(suggestions.status, "pending")));
  if (!item) return notAllowed;

  const status = decision === "approve" ? "approved" : "rejected";
  const decisionReason = parsed.data.reason || null;
  const decided = db
    .update(suggestions)
    .set({ status, decidedBy: actorUserId, decidedAt: new Date(), decisionReason })
    .where(eq(suggestions.id, id));
  const audit = db.insert(auditLog).values({
    actorUserId,
    action: `suggestion.${status}`,
    entity: "suggestion",
    entityId: id,
    meta: { orgId: item.orgId, kind: item.kind, name: item.name, reason: decisionReason },
  });

  if (decision === "reject") {
    await db.batch([decided, audit]);
  } else if (item.kind === "category") {
    const slug = slugify(item.name);
    if (!slug) return { error: "That name cannot be used as a category." };
    await db
      .insert(categories)
      .values({
        slug,
        name: item.name,
        sortOrder: sql`(select coalesce(max(sort_order), 0) + 1 from categories where parent_id is null)`,
      })
      .onConflictDoNothing({ target: categories.slug });
    const [category] = await db.select({ id: categories.id }).from(categories).where(eq(categories.slug, slug));
    await db.batch([
      db.insert(supplierCategories).values({ orgId: item.orgId, categoryId: category.id }).onConflictDoNothing(),
      decided,
      audit,
    ]);
  } else {
    const [profile] = await db.select({ ports: supplierProfiles.ports }).from(supplierProfiles).where(eq(supplierProfiles.orgId, item.orgId));
    const name = normalisePort(item.name);
    const ports = profile?.ports ?? [];
    const updated = ports.some((p) => portKey(p) === portKey(name)) ? ports : [...ports, name];
    await db.batch([db.update(supplierProfiles).set({ ports: updated }).where(eq(supplierProfiles.orgId, item.orgId)), decided, audit]);
  }
  refresh();
  return { ok: `Suggestion ${status}.` };
}
