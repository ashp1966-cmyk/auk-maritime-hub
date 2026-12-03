"use server";

import { auth } from "@clerk/nextjs/server";
import { sql } from "drizzle-orm";
import { refresh } from "next/cache";
import { z } from "zod";
import type { ActionState } from "@/components/action-form";
import { getDb } from "@/db";
import { notifyNewQuote } from "@/lib/notify";
import { currencies } from "@/lib/quote-options";
import { getActorId, getApprovedSupplier, visibleTo } from "@/lib/rfq";

const notAllowed = { error: "This action is not allowed." };

const schema = z.object({
  rfqId: z.uuid(),
  amount: z
    .string()
    .trim()
    .regex(/^\d{1,12}(\.\d{1,2})?$/, "Enter the total price as a number, with up to two decimals.")
    .refine((value) => Number(value) > 0, "The price must be more than zero."),
  currency: z.enum(currencies, "Choose a currency."),
  // Valid up to and including this day, South African time.
  validUntil: z.iso
    .date("Choose a validity date.")
    .refine((day) => new Date(`${day}T23:59:59+02:00`).getTime() > Date.now(), "The validity date has passed."),
  notes: z
    .string()
    .transform((value) => value.replace(/\r\n/g, "\n").trim())
    .pipe(z.string().max(2000, "Keep the notes under 2000 characters.")),
});

// Submits the organisation's quote, or revises it. One quote per supplier per request.
export async function submitQuote(_: ActionState, form: FormData): Promise<ActionState> {
  await auth.protect();
  const supplier = await getApprovedSupplier();
  const actorId = supplier && (await getActorId());
  if (!supplier || !actorId) return notAllowed;
  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { rfqId, amount, currency, validUntil, notes } = parsed.data;

  const db = getDb();
  // Quote, history and audit entry are written together. The request must be visible, open and in date.
  const [, result] = await db.batch([
    db.execute(sql`select pg_advisory_xact_lock(hashtext(${`${rfqId}:${supplier.orgId}`}))`),
    db.execute<{ revision: number }>(sql`
      with allowed as (
        select rfqs.id from rfqs
        where rfqs.id = ${rfqId} and rfqs.status = 'open' and rfqs.deadline > now()
          and ${visibleTo(supplier.orgId)}
        for update
      ), saved as (
        insert into quotes (rfq_id, supplier_org_id, amount, currency, valid_until, notes)
        select id, ${supplier.orgId}::uuid, ${amount}::numeric, ${currency}::text, ${validUntil}::date,
          ${notes || null}::text
        from allowed
        on conflict (rfq_id, supplier_org_id) do update set
          amount = excluded.amount, currency = excluded.currency, valid_until = excluded.valid_until,
          notes = excluded.notes, submitted_at = now(), updated_at = now()
        where quotes.status = 'submitted'
        returning *
      ), history as (
        insert into quote_revisions (quote_id, revision, amount, currency, valid_until, notes, submitted_by)
        select s.id, (select count(*) + 1 from quote_revisions v where v.quote_id = s.id)::int,
          s.amount, s.currency, s.valid_until, s.notes, ${actorId}::uuid
        from saved s
        returning revision
      )
      insert into audit_log (actor_user_id, action, entity, entity_id, meta)
      select ${actorId}::uuid, case when h.revision = 1 then 'quote.submit' else 'quote.revise' end, 'quote', s.id,
        jsonb_build_object('rfqId', s.rfq_id, 'supplierOrgId', s.supplier_org_id, 'revision', h.revision)
      from saved s, history h
      returning (meta->>'revision')::int as revision`),
  ]);
  const revision = result.rows[0]?.revision;
  if (!revision) return { error: "This request no longer accepts quotes." };
  if (revision === 1) notifyNewQuote(rfqId, supplier.orgId);
  refresh();
  return { ok: revision === 1 ? "Quote sent." : "Quote revised." };
}
