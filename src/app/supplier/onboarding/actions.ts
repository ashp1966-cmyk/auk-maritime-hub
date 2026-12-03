"use server";

import { del, get } from "@vercel/blob";
import { and, eq, inArray } from "drizzle-orm";
import { refresh } from "next/cache";
import { z } from "zod";
import type { ActionState } from "@/components/action-form";
import { getDb } from "@/db";
import { supplierCategories, supplierProfiles, verificationDocs } from "@/db/schema";
import { syncUser } from "@/lib/auth";
import { matchesSignature, uploadsConfigured } from "@/lib/blob";
import { docTypeKeys, docTypeLabel, fileTypes, isEditable, maxFileBytes, requiredDocs } from "@/lib/documents";
import { acceptanceStatement, hasAccepted } from "@/lib/legal";
import { getSupplierAdmin } from "@/lib/org";
import { countryKey, normaliseCountry, normalisePort, portKey } from "@/lib/ports";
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

const profileSchema = z.object({
  summary: z.string().trim().max(2000, "Keep the summary under 2000 characters."),
  website: z.union([z.literal(""), z.url({ protocol: /^https?$/ }).max(300)], {
    error: "Enter a full web address starting with https://",
  }),
  countries: tags(normaliseCountry, countryKey),
  ports: tags(normalisePort, portKey),
  categories: z.array(z.uuid()).max(50),
});

export async function saveProfile(_: ActionState, form: FormData): Promise<ActionState> {
  const supplier = await editableSupplier();
  if (!supplier) return notAllowed;

  const parsed = profileSchema.safeParse({
    summary: form.get("summary") ?? "",
    website: String(form.get("website") ?? "").trim(),
    countries: form.get("countries") ?? "",
    ports: form.get("ports") ?? "",
    categories: form.getAll("categories"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { categories: chosen, summary, website, countries, ports } = parsed.data;
  const allowed = new Set((await getServiceCategories()).map((c) => c.id));
  if (chosen.some((id) => !allowed.has(id))) return { error: "Choose categories from the list." };

  const db = getDb();
  const orgId = supplier.org.id;
  const update = db
    .update(supplierProfiles)
    .set({ summary: summary || null, website: website || null, countries, ports })
    .where(editableProfile(orgId));
  const clear = db.delete(supplierCategories).where(eq(supplierCategories.orgId, orgId));
  const unique = [...new Set(chosen)];
  if (unique.length) {
    const add = db.insert(supplierCategories).values(unique.map((categoryId) => ({ orgId, categoryId })));
    await db.batch([update, clear, add]);
  } else {
    await db.batch([update, clear]);
  }
  refresh();
  return { ok: "Profile saved." };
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
  const [docs, chosen] = await Promise.all([getDocs(org.id), getSupplierCategories(org.id)]);
  const missing: string[] = [];
  if (!profile.summary) missing.push("summary");
  if (!profile.countries.length) missing.push("countries served");
  if (!profile.ports.length) missing.push("ports served");
  if (!chosen.length) missing.push("at least one service category");
  for (const [type, count] of Object.entries(requiredDocs)) {
    const have = docs.filter((d) => d.docType === type && d.status !== "rejected").length;
    if (have < count) missing.push(`${docTypeLabel(type).toLowerCase()} (${have} of ${count})`);
  }
  if (missing.length) return { error: `Save or upload these first: ${missing.join(", ")}.` };

  const now = new Date();
  const db = getDb();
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
