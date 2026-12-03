"use server";

import { auth } from "@clerk/nextjs/server";
import { sql } from "drizzle-orm";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { ActionState } from "@/components/action-form";
import { getDb } from "@/db";
import { otherDetailsMin, otherSlug } from "@/lib/categories";
import { getApprovedSupplierOptions } from "@/lib/directory";
import { notifyAward, notifyRfqPublished } from "@/lib/notify";
import { normaliseCountry, normalisePort } from "@/lib/ports";
import { getActorId, getBuyer, getBuyerRfq } from "@/lib/rfq";
import { getServiceCategories } from "@/lib/supplier-data";

const notAllowed = { error: "This action is not allowed." };
// New requests per buyer organisation.
const hourlyLimit = 10;
const dailyLimit = 30;

const place = z.string().trim().max(80, "Country and port can be up to 80 characters.");
const rfqSchema = z.object({
  id: z.union([z.literal(""), z.uuid()]),
  intent: z.enum(["draft", "publish"]),
  categoryId: z.uuid("Choose a category."),
  title: z.string().trim().min(1, "Enter a title.").max(150, "Keep the title under 150 characters."),
  details: z.string().trim().max(4000, "Keep the details under 4000 characters."),
  country: place.transform(normaliseCountry),
  port: place.transform(normalisePort),
  // The deadline is the end of the chosen day, South African time.
  deadline: z.iso
    .date("Choose a response deadline.")
    .transform((day) => new Date(`${day}T23:59:59+02:00`))
    .refine((date) => date.getTime() > Date.now(), "The deadline must be in the future."),
  visibility: z.enum(["open", "targeted"]),
  suppliers: z.array(z.uuid()).max(50, "Invite up to 50 suppliers."),
});

// One statement, so the status change and its audit entry happen together or not at all.
const publishStatement = (id: string, buyerOrgId: string, actorId: string) => sql`
  with changed as (
    update rfqs set status = 'open', published_at = now(), updated_at = now()
    where id = ${id} and buyer_org_id = ${buyerOrgId} and status = 'draft' and deadline > now()
      and (length(btrim(coalesce(details, ''))) >= ${otherDetailsMin} or not exists (
        select 1 from categories c where c.id = rfqs.category_id and c.slug = ${otherSlug}))
      and (visibility = 'open' or exists (
        select 1 from rfq_invites i
        join supplier_profiles p on p.org_id = i.supplier_org_id and p.status = 'approved'
        where i.rfq_id = rfqs.id))
    returning id
  )
  insert into audit_log (actor_user_id, action, entity, entity_id, meta)
  select ${actorId}::uuid, 'rfq.publish', 'rfq', id, jsonb_build_object('buyerOrgId', ${buyerOrgId}::text)
  from changed
  returning entity_id`;

export async function saveRfq(_: ActionState, form: FormData): Promise<ActionState> {
  await auth.protect();
  const buyer = await getBuyer();
  const actorId = buyer && (await getActorId());
  if (!buyer || !actorId) return notAllowed;

  const value = (key: string) => form.get(key) ?? "";
  const parsed = rfqSchema.safeParse({
    id: value("id"),
    intent: value("intent"),
    categoryId: value("categoryId"),
    title: value("title"),
    details: value("details"),
    country: value("country"),
    port: value("port"),
    deadline: value("deadline"),
    visibility: value("visibility"),
    suppliers: form.getAll("suppliers"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { intent, categoryId, title, details, country, port, deadline, visibility } = parsed.data;

  const category = (await getServiceCategories()).find((c) => c.id === categoryId);
  if (!category) return { error: "Choose a category from the list." };
  if (category.slug === otherSlug && details.length < otherDetailsMin) {
    return { error: `For Other, describe what you need in Details (at least ${otherDetailsMin} characters).` };
  }
  const invited = visibility === "targeted" ? [...new Set(parsed.data.suppliers)] : [];
  if (invited.length) {
    const approved = new Set((await getApprovedSupplierOptions()).map((s) => s.orgId));
    if (invited.some((id) => !approved.has(id))) return { error: "Choose suppliers from the list." };
  }
  if (intent === "publish" && visibility === "targeted" && !invited.length) {
    return { error: "Pick at least one supplier for a targeted request." };
  }

  const existing = parsed.data.id;
  if (existing && (await getBuyerRfq(buyer.orgId, existing))?.status !== "draft") return notAllowed;

  const db = getDb();
  const id = existing || crypto.randomUUID();
  const ownDraft = sql`select 1 from rfqs where id = ${id} and buyer_org_id = ${buyer.orgId} and status = 'draft'`;
  const when = deadline.toISOString();

  // A batch is one transaction. The lock serialises writes per organisation, so the limit holds.
  const lock = db.execute(sql`select pg_advisory_xact_lock(hashtext(${buyer.orgId}))`);
  const write = existing
    ? db.execute(sql`
        update rfqs set category_id = ${categoryId}, title = ${title}, details = ${details || null},
          country = ${country || null}, port = ${port || null}, deadline = ${when}::timestamptz,
          visibility = ${visibility}::rfq_visibility, updated_at = now()
        where id = ${id} and buyer_org_id = ${buyer.orgId} and status = 'draft'
        returning id`)
    : db.execute(sql`
        insert into rfqs (id, buyer_org_id, category_id, title, details, country, port, deadline, visibility, status)
        select ${id}::uuid, ${buyer.orgId}::uuid, ${categoryId}::uuid, ${title}::text, ${details || null}::text,
          ${country || null}::text, ${port || null}::text, ${when}::timestamptz, ${visibility}::rfq_visibility, 'draft'
        where (select count(*) from rfqs where buyer_org_id = ${buyer.orgId}
                 and created_at > now() - interval '1 hour') < ${hourlyLimit}
          and (select count(*) from rfqs where buyer_org_id = ${buyer.orgId}
                 and created_at > now() - interval '1 day') < ${dailyLimit}
        returning id`);
  const clear = db.execute(sql`delete from rfq_invites where rfq_id = ${id} and exists (${ownDraft})`);
  const invite = db.execute(
    invited.length
      ? sql`
          insert into rfq_invites (rfq_id, supplier_org_id)
          select ${id}::uuid, org_id from supplier_profiles
          where status = 'approved' and org_id in ${invited} and exists (${ownDraft})`
      : sql`select 1`,
  );
  const log = db.execute(sql`
    insert into audit_log (actor_user_id, action, entity, entity_id, meta)
    select ${actorId}::uuid, ${existing ? "rfq.update_draft" : "rfq.create"}::text, 'rfq', ${id}::uuid,
      jsonb_build_object('buyerOrgId', ${buyer.orgId}::text)
    where exists (${ownDraft})`);
  const publish = db.execute(intent === "publish" ? publishStatement(id, buyer.orgId, actorId) : sql`select 1`);

  const [, written, , , , published] = await db.batch([lock, write, clear, invite, log, publish]);
  if (!written.rows.length) {
    return existing ? notAllowed : { error: "Too many new requests. Please try again later." };
  }
  if (intent === "publish" && published.rows.length) notifyRfqPublished(id);
  // Editing a draft stays on the same page, so refresh it.
  if (existing) refresh();
  redirect(`/buyer/rfqs/${id}`);
}

const changeSchema = z.object({ id: z.uuid(), intent: z.enum(["publish", "cancel", "close"]) });

export async function changeRfq(_: ActionState, form: FormData): Promise<ActionState> {
  await auth.protect();
  const buyer = await getBuyer();
  const actorId = buyer && (await getActorId());
  const parsed = changeSchema.safeParse(Object.fromEntries(form));
  if (!buyer || !actorId || !parsed.success) return notAllowed;
  const { id, intent } = parsed.data;
  // Any buyer member may publish; only organisation admins may cancel or close.
  if (intent !== "publish" && !buyer.isOrgAdmin) return notAllowed;

  const statement =
    intent === "publish"
      ? publishStatement(id, buyer.orgId, actorId)
      : sql`
          with changed as (
            update rfqs set status = ${intent === "cancel" ? "cancelled" : "closed"}::rfq_status, updated_at = now()
            where id = ${id} and buyer_org_id = ${buyer.orgId}
              and ${intent === "cancel" ? sql`status in ('draft', 'open')` : sql`status = 'open'`}
            returning id
          )
          insert into audit_log (actor_user_id, action, entity, entity_id, meta)
          select ${actorId}::uuid, ${`rfq.${intent}`}::text, 'rfq', id,
            jsonb_build_object('buyerOrgId', ${buyer.orgId}::text)
          from changed
          returning entity_id`;
  const result = await getDb().execute(statement);
  if (!result.rows.length) {
    return {
      error:
        intent === "publish"
          ? "Not published. Check that the deadline is in the future, a targeted request has an approved supplier and a request in Other has details."
          : "This request can no longer be changed.",
    };
  }
  if (intent === "publish") notifyRfqPublished(id);
  refresh();
  return { ok: "Request updated." };
}

const awardSchema = z.object({ rfqId: z.uuid(), quoteId: z.uuid() });

export async function awardQuote(_: ActionState, form: FormData): Promise<ActionState> {
  await auth.protect();
  const buyer = await getBuyer();
  const actorId = buyer && (await getActorId());
  const parsed = awardSchema.safeParse(Object.fromEntries(form));
  if (!buyer?.isOrgAdmin || !actorId || !parsed.success) return notAllowed;
  const { rfqId, quoteId } = parsed.data;

  const db = getDb();
  // Lock the request first, so that a quote arriving at the same moment is either included or refused.
  const [, result] = await db.batch([
    db.execute(sql`select id from rfqs where id = ${rfqId} and buyer_org_id = ${buyer.orgId} for update`),
    db.execute(sql`
      with changed as (
        update rfqs set status = 'awarded', updated_at = now()
        where id = ${rfqId} and buyer_org_id = ${buyer.orgId} and status = 'open'
          and exists (select 1 from quotes where id = ${quoteId} and rfq_id = rfqs.id and status = 'submitted')
        returning id
      ), decided as (
        update quotes set updated_at = now(),
          status = (case when id = ${quoteId} then 'accepted' else 'declined' end)::quote_status
        where rfq_id in (select id from changed) and status = 'submitted'
        returning id
      )
      insert into audit_log (actor_user_id, action, entity, entity_id, meta)
      select ${actorId}::uuid, 'rfq.award', 'rfq', id, jsonb_build_object(
        'buyerOrgId', ${buyer.orgId}::text, 'quoteId', ${quoteId}::text, 'quotes', (select count(*) from decided))
      from changed
      returning entity_id`),
  ]);
  if (!result.rows.length) return { error: "This quote can no longer be awarded." };
  notifyAward(rfqId);
  refresh();
  return { ok: "Quote awarded." };
}
