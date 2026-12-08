"use server";

import { del, get } from "@vercel/blob";
import { and, eq, inArray } from "drizzle-orm";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { ActionState } from "@/components/action-form";
import { getDb } from "@/db";
import { suggestions, supplierCategories, supplierProfiles, verificationDocs } from "@/db/schema";
import { syncUser } from "@/lib/auth";
import { matchesSignature, uploadsConfigured } from "@/lib/blob";
import { docTypeKeys, docTypeLabel, fileTypes, isEditable, maxFileBytes, requiredDocs } from "@/lib/documents";
import { acceptanceStatement, hasAccepted } from "@/lib/legal";
import { getSupplierAdmin } from "@/lib/org";
import { countryKey, knownPort, normaliseCountry, normalisePort, portKey } from "@/lib/ports";
import { maxSuggestions } from "@/lib/suggestions";
import { getDocs, getServiceCategories, getSupplierCategories } from "@/lib/supplier-data";

const notAllowed = { error: "You cannot change this profile. It may already be submitted." };

async function editableSupplier() {
  const supplier = await getSupplierAdmin();
  if (!supplier || !isEditable(supplier.profile.status)) return null;
  await syncUser();
  return supplier;
}

const editableProfile = (orgId: string) =>
  and(eq(supplierProfiles.orgId, orgId), inArray(supplierProfiles.status, ["draft", "rejected"]));

// Comma or newline separated text to one entry per place, in the register's spelling where known.
const tags = (normalise: (text: string) => string, key: (text: string) => string) =>
  z
    .string()
    .transform((value) => {
      const entries = value.split(/[,\n]/).map(normalise).filter(Boolean);
      return [...new Map(entries.map((item) => [key(item), item])).values()];
    })
    .pipe(z.array(z.string().max(80, "Each entry can be up to 80 characters.")).max(100, "Use up to 100 entries."));

const basicsSchema = z.object({
  summary: z.string().trim().max(2000, "Keep the summary under 2000 characters."),
  website: z.union([z.literal(""), z.url({ protocol: /^https?$/ }).max(300)], {
    error: "Enter a full web address starting with https://",
  }),
});

const areasSchema = z.object({ countries: tags(normaliseCountry, countryKey), ports: tags(normalisePort, portKey) });

const next = (step: string) => redirect(`/supplier/onboarding?step=${step}`);

export async function saveBasics(_: ActionState, form: FormData): Promise<ActionState> {
  const supplier = await editableSupplier();
  if (!supplier) return notAllowed;
  const parsed = basicsSchema.safeParse({
    summary: form.get("summary") ?? "",
    website: String(form.get("website") ?? "").trim(),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { summary, website } = parsed.data;
  if (!summary) return { error: "Write a short summary of your company and services." };
  await getDb()
    .update(supplierProfiles)
    .set({ summary, website: website || null })
    .where(editableProfile(supplier.org.id));
  return next("categories");
}

export async function saveCategories(_: ActionState, form: FormData): Promise<ActionState> {
  const supplier = await editableSupplier();
  if (!supplier) return notAllowed;
  const parsed = z.array(z.uuid()).max(50).safeParse(form.getAll("categories"));
  if (!parsed.success) return { error: "Choose categories from the list." };
  const allowed = new Set((await getServiceCategories()).map((c) => c.id));
  if (parsed.data.some((id) => !allowed.has(id))) return { error: "Choose categories from the list." };
  const unique = [...new Set(parsed.data)];
  const db = getDb();
  const orgId = supplier.org.id;
  if (!unique.length && !(await db.$count(suggestions, and(eq(suggestions.orgId, orgId), eq(suggestions.kind, "category"), eq(suggestions.status, "pending"))))) {
    return { error: "Choose at least one category, or suggest one that is missing." };
  }
  const clear = db.delete(supplierCategories).where(eq(supplierCategories.orgId, orgId));
  if (unique.length) {
    await db.batch([clear, db.insert(supplierCategories).values(unique.map((categoryId) => ({ orgId, categoryId })))]);
  } else {
    await clear;
  }
  return next("areas");
}

export async function saveAreas(_: ActionState, form: FormData): Promise<ActionState> {
  const supplier = await editableSupplier();
  if (!supplier) return notAllowed;
  const parsed = areasSchema.safeParse({ countries: form.get("countries") ?? "", ports: form.get("ports") ?? "" });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { countries, ports } = parsed.data;
  if (!countries.length) return { error: "Choose at least one country you serve." };
  await getDb().update(supplierProfiles).set({ countries, ports }).where(editableProfile(supplier.org.id));
  return next("documents");
}

const suggestionSchema = z.object({
  kind: z.enum(["category", "port"]),
  name: z.string().trim().min(2, "Enter a name.").max(80, "Keep the name under 80 characters."),
});

// A category or port that is missing from the lists. It is not used until AUK approves it.
export async function suggestItem(_: ActionState, form: FormData): Promise<ActionState> {
  const supplier = await editableSupplier();
  if (!supplier) return notAllowed;
  const parsed = suggestionSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { kind } = parsed.data;
  const name = kind === "port" ? normalisePort(parsed.data.name) : parsed.data.name.replace(/\s+/g, " ");
  const db = getDb();
  const orgId = supplier.org.id;

  if (kind === "port" && knownPort(name)) return { error: "That port is already in the list. Select it above." };
  if (kind === "category") {
    const existing = (await getServiceCategories()).find((c) => c.name.toLowerCase() === name.toLowerCase());
    if (existing) return { error: "That category is already in the list. Select it above." };
  }
  if ((await db.$count(suggestions, and(eq(suggestions.orgId, orgId), eq(suggestions.kind, kind)))) >= maxSuggestions) {
    return { error: `You can suggest up to ${maxSuggestions}.` };
  }
  const inserted = await db.insert(suggestions).values({ orgId, kind, name }).onConflictDoNothing().returning({ id: suggestions.id });
  if (!inserted.length) return { error: "You have already suggested that." };
  refresh();
  return { ok: "Sent to AUK for approval." };
}

export async function withdrawSuggestion(_: ActionState, form: FormData): Promise<ActionState> {
  const supplier = await editableSupplier();
  if (!supplier) return notAllowed;
  const id = z.uuid().safeParse(form.get("id"));
  if (!id.success) return notAllowed;
  await getDb()
    .delete(suggestions)
    .where(and(eq(suggestions.id, id.data), eq(suggestions.orgId, supplier.org.id), eq(suggestions.status, "pending")));
  refresh();
  return { ok: "Removed." };
}

const documentSchema = z.object({
  pathname: z.string().max(200),
  docType: z.enum(docTypeKeys),
  expiresAt: z.union([z.literal(""), z.iso.date()]),
});

// Called after the browser has uploaded to Blob. Nothing the browser says about the file is trusted.
export async function addDocument(input: z.input<typeof documentSchema>): Promise<ActionState> {
  if (!uploadsConfigured()) return { error: "Uploads not configured" };
  const supplier = await editableSupplier();
  if (!supplier) return notAllowed;
  const user = await syncUser();
  if (!user || !(await hasAccepted(user.id, "supplier_documents"))) return { error: "Accept the document consent first." };
  const parsed = documentSchema.safeParse(input);
  if (!parsed.success) return { error: "Check the document type and expiry date." };

  const { pathname, docType, expiresAt } = parsed.data;
  const orgId = supplier.org.id;
  if (!pathname.startsWith(`docs/${orgId}/`) || pathname.includes("..")) return notAllowed;

  const db = getDb();
  if (await db.$count(verificationDocs, eq(verificationDocs.fileUrl, pathname))) {
    return { error: "That file is already recorded." };
  }
  if ((await db.$count(verificationDocs, eq(verificationDocs.orgId, orgId))) >= 30) {
    await del(pathname);
    return { error: "Document limit reached. Remove one first." };
  }

  const file = await get(pathname, { access: "private", useCache: false });
  if (!file || file.statusCode !== 200) return { error: "The upload was not found. Please try again." };
  const { contentType, size } = file.blob;
  const validType = await matchesSignature(file.stream, contentType);
  if (!validType || !(contentType in fileTypes) || size > maxFileBytes) {
    await del(pathname);
    return { error: "Only PDF, JPG or PNG files of up to 10 MB are accepted." };
  }

  await db.insert(verificationDocs).values({
    orgId,
    docType,
    fileUrl: pathname,
    expiresAt: expiresAt ? new Date(`${expiresAt}T23:59:59Z`) : null,
  });
  refresh();
  return { ok: "Document uploaded." };
}

export async function removeDocument(_: ActionState, form: FormData): Promise<ActionState> {
  const supplier = await editableSupplier();
  if (!supplier) return notAllowed;
  const id = z.uuid().safeParse(form.get("id"));
  if (!id.success) return notAllowed;
  if (!uploadsConfigured()) return { error: "Uploads not configured" };

  const own = and(eq(verificationDocs.id, id.data), eq(verificationDocs.orgId, supplier.org.id));
  const db = getDb();
  const [doc] = await db.select({ path: verificationDocs.fileUrl }).from(verificationDocs).where(own);
  if (!doc) return notAllowed;
  await del(doc.path);
  await db.delete(verificationDocs).where(own);
  refresh();
  return { ok: "Document removed." };
}

export async function submitProfile(_: ActionState, form: FormData): Promise<ActionState> {
  const supplier = await editableSupplier();
  if (!supplier) return notAllowed;
  if (!z.literal("on").safeParse(form.get("consent")).success) {
    return { error: "Tick the consent box to submit." };
  }
  const user = await syncUser();
  if (!user) return notAllowed;
  if (!(await hasAccepted(user.id, "supplier_documents"))) return { error: "Accept the document consent first." };

  const { org, profile } = supplier;
  const db = getDb();
  const [docs, chosen] = await Promise.all([getDocs(org.id), getSupplierCategories(org.id)]);
  const missing: string[] = [];
  if (!profile.summary) missing.push("summary");
  if (!profile.countries.length) missing.push("countries served");
  if (!profile.ports.length && !(await db.$count(suggestions, and(eq(suggestions.orgId, org.id), eq(suggestions.kind, "port"), eq(suggestions.status, "pending"))))) {
    missing.push("ports served");
  }
  if (!chosen.length && !(await db.$count(suggestions, and(eq(suggestions.orgId, org.id), eq(suggestions.kind, "category"), eq(suggestions.status, "pending"))))) {
    missing.push("at least one service category");
  }
  for (const [type, count] of Object.entries(requiredDocs)) {
    const have = docs.filter((d) => d.docType === type && d.status !== "rejected").length;
    if (have < count) missing.push(`${docTypeLabel(type).toLowerCase()} (${have} of ${count})`);
  }
  if (missing.length) return { error: `Save or upload these first: ${missing.join(", ")}.` };

  const now = new Date();
  await db.batch([
    db.execute(acceptanceStatement(user.id, "public_listing")),
    db
      .update(supplierProfiles)
      .set({ status: "pending", consentAt: now, submittedAt: now, decisionReason: null })
      .where(editableProfile(org.id)),
  ]);
  refresh();
  return { ok: "Submitted for review." };
}
