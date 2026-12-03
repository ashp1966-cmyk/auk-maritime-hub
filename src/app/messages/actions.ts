"use server";

import { auth } from "@clerk/nextjs/server";
import { sql } from "drizzle-orm";
import { refresh } from "next/cache";
import { z } from "zod";
import type { ActionState } from "@/components/action-form";
import { getDb } from "@/db";
import { getThread } from "@/lib/messages";
import { notifyNewMessage } from "@/lib/notify";
import { getActorId } from "@/lib/rfq";

const notAllowed = { error: "This action is not allowed." };
const hourlyLimit = 20;

const schema = z.object({
  rfqId: z.uuid(),
  supplierOrgId: z.uuid(),
  // Browsers send CRLF, which would count each new line twice.
  body: z
    .string()
    .transform((value) => value.replace(/\r\n/g, "\n").trim())
    .pipe(z.string().min(1, "Enter a message.").max(2000, "Keep the message under 2000 characters.")),
});

export async function sendMessage(_: ActionState, form: FormData): Promise<ActionState> {
  await auth.protect();
  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { rfqId, supplierOrgId, body } = parsed.data;
  const thread = await getThread(rfqId, supplierOrgId);
  const actorId = thread && (await getActorId());
  if (!thread || !actorId) return notAllowed;

  const db = getDb();
  // The lock serialises one user's sends, so the limit holds. The text is not copied into the audit log.
  const [, result] = await db.batch([
    db.execute(sql`select pg_advisory_xact_lock(hashtext(${actorId}))`),
    db.execute(sql`
      with sent as (
        insert into messages (rfq_id, supplier_org_id, sender_org_id, sender_user_id, body)
        select ${thread.rfqId}::uuid, ${thread.supplierOrgId}::uuid, ${thread.orgId}::uuid, ${actorId}::uuid,
          ${body}::text
        where (select count(*) from messages where sender_user_id = ${actorId}
                 and created_at > now() - interval '1 hour') < ${hourlyLimit}
        returning id, rfq_id
      )
      insert into audit_log (actor_user_id, action, entity, entity_id, meta)
      select ${actorId}::uuid, 'message.send', 'message', id, jsonb_build_object(
        'rfqId', rfq_id, 'supplierOrgId', ${thread.supplierOrgId}::text, 'senderOrgId', ${thread.orgId}::text)
      from sent
      returning entity_id`),
  ]);
  if (!result.rows.length) return { error: "Message limit reached. Please try again later." };
  notifyNewMessage(thread.rfqId, thread.supplierOrgId, thread.orgId);
  refresh();
  return { ok: "Message sent." };
}
