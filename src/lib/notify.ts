import "server-only";
import { and, eq } from "drizzle-orm";
import { after } from "next/server";
import { getDb } from "@/db";
import { categories, orgs, quotes, rfqInvites, rfqs, supplierCategories, supplierProfiles } from "@/db/schema";
import { coversCategory } from "./categories";
import { redactContacts } from "./directory";
import { formatDate } from "./documents";
import { sendEmail, type Email } from "./email";
import { formatAmount } from "./quote-options";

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
  const [row] = await getDb()
    .select({ rfq: rfqs, category: categories.name })
    .from(rfqs)
    .innerJoin(categories, eq(categories.id, rfqs.categoryId))
    .where(eq(rfqs.id, rfqId));
  return row && { ...row.rfq, category: row.category };
}

// Suppliers are told the category only: never the title, the request text or who the buyer is.
const subjectFor = (start: string, name: string) => `${start}: ${name.replace(/\s+/g, " ").trim()}`;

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
          .selectDistinct({ orgId: supplierCategories.orgId })
          .from(supplierCategories)
          .innerJoin(supplierProfiles, eq(supplierProfiles.orgId, supplierCategories.orgId))
          .where(and(coversCategory(rfq.categoryId), approved));
    return suppliers.map(({ orgId }) => ({
      orgId,
      rfqId,
      event: targeted ? "rfq_invitation" : "rfq_match",
      subject: subjectFor("New request", rfq.category),
      line: [
        `Category: ${rfq.category}`,
        // Country and port are free text, so contact details are stripped.
        `Country: ${redactContacts(rfq.country) || "Not provided"}`,
        `Port: ${redactContacts(rfq.port) || "Not provided"}`,
        `Response deadline: ${formatDate(rfq.deadline)}`,
      ].join("\n"),
      path: supplierPath(rfqId),
    }));
  });
}

export function notifyNewQuote(rfqId: string, supplierOrgId: string) {
  later(async () => {
    const rfq = await getRfq(rfqId);
    const [quote] = await getDb()
      .select({ supplier: orgs.name, currency: quotes.currency, amount: quotes.amount })
      .from(quotes)
      .innerJoin(orgs, eq(orgs.id, quotes.supplierOrgId))
      .where(and(eq(quotes.rfqId, rfqId), eq(quotes.supplierOrgId, supplierOrgId)));
    if (!rfq || !quote) return [];
    return [
      {
        orgId: rfq.buyerOrgId,
        adminsOnly: true,
        rfqId,
        event: "quote_received",
        subject: subjectFor("New quote on", rfq.title),
        line: `Supplier: ${quote.supplier}\nPrice: ${quote.currency} ${formatAmount(quote.amount)}`,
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
        subject: toSupplier
          ? subjectFor("New message about a request", rfq.category)
          : subjectFor("New message on", rfq.title),
        // The message itself stays on the platform.
        line: "You have a new message on AUK Maritime Hub.",
        path: toSupplier ? supplierPath(rfqId) : `${buyerPath(rfqId)}/messages/${supplierOrgId}`,
      },
    ];
  });
}

export function notifyAward(rfqId: string) {
  later(async () => {
    const rfq = await getRfq(rfqId);
    if (!rfq) return [];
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
        subject: subjectFor(q.status === "accepted" ? "Request awarded" : "Request update", rfq.category),
        line:
          q.status === "accepted"
            ? "Your quote was awarded. Agree the contract directly with the buyer."
            : "The request has been awarded to another supplier.",
        path: supplierPath(rfqId),
      }));
  });
}
