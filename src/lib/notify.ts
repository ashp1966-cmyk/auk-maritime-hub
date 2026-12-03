import "server-only";
import { and, eq } from "drizzle-orm";
import { after } from "next/server";
import { getDb } from "@/db";
import { quotes, rfqInvites, rfqs, supplierCategories, supplierProfiles } from "@/db/schema";
import { sendEmail, type Email } from "./email";

// Resend limits how fast messages may be sent.
const pause = () => new Promise((resolve) => setTimeout(resolve, process.env.RESEND_API_KEY ? 600 : 0));

// Runs after the response, so email never delays or fails what the user did.
function later(build: () => Promise<Email[]>) {
  after(async () => {
    try {
      for (const [index, email] of (await build()).entries()) {
        if (index) await pause();
        await sendEmail(email);
      }
    } catch {
      console.error("Could not prepare a notification");
    }
  });
}

async function getRfq(rfqId: string) {
  const [rfq] = await getDb().select().from(rfqs).where(eq(rfqs.id, rfqId));
  return rfq;
}

const supplierPath = (rfqId: string) => `/supplier/requests/${rfqId}`;
const buyerPath = (rfqId: string) => `/buyer/rfqs/${rfqId}`;

export function notifyRfqPublished(rfqId: string) {
  later(async () => {
    const rfq = await getRfq(rfqId);
    if (!rfq) return [];
    const targeted = rfq.visibility === "targeted";
    const approved = eq(supplierProfiles.status, "approved");
    const db = getDb();
    const suppliers = targeted
      ? await db
          .select({ orgId: rfqInvites.supplierOrgId })
          .from(rfqInvites)
          .innerJoin(supplierProfiles, eq(supplierProfiles.orgId, rfqInvites.supplierOrgId))
          .where(and(eq(rfqInvites.rfqId, rfqId), approved))
      : await db
          .select({ orgId: supplierCategories.orgId })
          .from(supplierCategories)
          .innerJoin(supplierProfiles, eq(supplierProfiles.orgId, supplierCategories.orgId))
          .where(and(eq(supplierCategories.categoryId, rfq.categoryId), approved));
    return suppliers.map(({ orgId }) => ({
      orgId,
      rfqId,
      event: targeted ? "rfq_invitation" : "rfq_match",
      subject: targeted ? "You are invited to quote" : "A new request matches your services",
      line: targeted
        ? "A buyer has invited your organisation to quote on a request."
        : "A new request for quote has been posted in one of your service categories.",
      path: supplierPath(rfqId),
    }));
  });
}

export function notifyNewQuote(rfqId: string) {
  later(async () => {
    const rfq = await getRfq(rfqId);
    if (!rfq) return [];
    return [
      {
        orgId: rfq.buyerOrgId,
        adminsOnly: true,
        rfqId,
        event: "quote_received",
        subject: "New quote received",
        line: "A supplier has sent a quote on one of your requests.",
        path: buyerPath(rfqId),
      },
    ];
  });
}

export function notifyNewMessage(rfqId: string, supplierOrgId: string, senderOrgId: string) {
  later(async () => {
    const rfq = await getRfq(rfqId);
    if (!rfq) return [];
    const toSupplier = senderOrgId !== supplierOrgId;
    return [
      {
        orgId: toSupplier ? supplierOrgId : rfq.buyerOrgId,
        rfqId,
        event: "new_message",
        subject: "New message about a request",
        // The message itself stays on the platform.
        line: "You have a new message on AUK Maritime Hub.",
        path: toSupplier ? supplierPath(rfqId) : `${buyerPath(rfqId)}/messages/${supplierOrgId}`,
      },
    ];
  });
}

export function notifyAward(rfqId: string) {
  later(async () => {
    const rows = await getDb()
      .select({ orgId: quotes.supplierOrgId, status: quotes.status })
      .from(quotes)
      .where(eq(quotes.rfqId, rfqId));
    return rows
      .filter((q) => q.status === "accepted" || q.status === "declined")
      .map((q) => ({
        orgId: q.orgId,
        rfqId,
        event: "award_result",
        subject: q.status === "accepted" ? "Your quote was awarded" : "Your quote was not awarded",
        line:
          q.status === "accepted"
            ? "The buyer has awarded the request to your organisation. Agree the contract directly with the buyer."
            : "The buyer has awarded the request to another supplier.",
        path: supplierPath(rfqId),
      }));
  });
}
