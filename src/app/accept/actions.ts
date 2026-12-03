"use server";

import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { z } from "zod";
import type { ActionState } from "@/components/action-form";
import { getDb } from "@/db";
import { syncUser } from "@/lib/auth";
import { acceptanceStatement, pendingDocuments } from "@/lib/legal";
import { getSupplierAdmin } from "@/lib/org";
import { safeNext } from "./next-path";

const unticked = { error: "Tick every box to continue." };

export async function acceptPending(_: ActionState, form: FormData): Promise<ActionState> {
  const { userId } = await auth.protect();
  await syncUser();
  const pending = await pendingDocuments(userId);
  if (pending.some((d) => !z.literal("on").safeParse(form.get(d)).success)) return unticked;
  for (const document of pending) await getDb().execute(acceptanceStatement(userId, document));
  redirect(safeNext(form.get("next")));
}

// Consent to AUK reading vetting documents, given before the first upload.
export async function acceptDocuments(_: ActionState, form: FormData): Promise<ActionState> {
  const { userId } = await auth.protect();
  if (!(await getSupplierAdmin())) return { error: "This action is not allowed." };
  if (!z.literal("on").safeParse(form.get("consent")).success) return { error: "Tick the box to continue." };
  await syncUser();
  await getDb().execute(acceptanceStatement(userId, "supplier_documents"));
  refresh();
  return { ok: "Thank you. You can now upload documents." };
}
