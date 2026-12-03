import { auth } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { messagingNotice } from "@/app/content-legal";
import { ActionForm } from "@/components/action-form";
import { Notice } from "@/components/legal-text";
import { CoverageBadge } from "@/components/coverage-badge";
import { QuoteDetails, RevisionHistory } from "@/components/quote-details";
import { RfqDetails } from "@/components/rfq-details";
import { SimplePage } from "@/components/simple-page";
import { StatusBadge } from "@/components/status-badge";
import { MessageForm, MessageList } from "@/components/thread";
import { buttonPrimary, card, field } from "@/components/ui";
import { getBuyerNameForSupplier, getMessages, markRead } from "@/lib/messages";
import { currencies, quoteState } from "@/lib/quote-options";
import { getOwnQuote, getRevisions } from "@/lib/quotes";
import { getActorId, getApprovedSupplier, getSupplierRfq, matchesCoverage } from "@/lib/rfq";
import { submitQuote } from "../actions";

export const metadata: Metadata = { title: "Request", robots: { index: false } };

const section = `${card} grid max-w-2xl gap-4 p-6`;
const heading = "text-xl font-bold text-ink";
const label = "grid gap-1 text-sm font-semibold";

async function Request({ params }: Pick<PageProps<"/supplier/requests/[id]">, "params">) {
  await auth.protect();
  const supplier = await getApprovedSupplier();
  const { id } = await params;
  const rfq = supplier && (await getSupplierRfq(supplier.orgId, id));
  if (!supplier || !rfq) notFound();

  const [quote, messages, buyerName, userId] = await Promise.all([
    getOwnQuote(supplier.orgId, rfq.id),
    getMessages(rfq.id, supplier.orgId),
    getBuyerNameForSupplier(rfq.id, supplier.orgId),
    getActorId(),
  ]);
  const revisions = quote ? await getRevisions(quote.id) : [];
  const last = messages.at(-1);
  const thread = { rfqId: rfq.id, rfqTitle: rfq.title, supplierOrgId: supplier.orgId, orgId: supplier.orgId };
  if (userId && last) await markRead(userId, { ...thread, side: "supplier" }, last.id);
  // The actions repeat this check on the server's clock.
  const accepting = rfq.status === "open" && !!rfq.deadline && rfq.deadline > new Date();

  return (
    <SimplePage title={rfq.title}>
      <p className="flex flex-wrap items-center gap-3">
        <StatusBadge status={rfq.status} />
        {matchesCoverage(rfq, supplier.profile) && <CoverageBadge />}
        <Link href="/supplier/requests" className="text-sea underline">
          Back to requests
        </Link>
      </p>
      <section className={section}>
        <RfqDetails rfq={rfq} />
      </section>

      <section className={section}>
        <h2 className={heading}>Your quote</h2>
        <p>
          <StatusBadge status={quoteState(quote?.status)} />
        </p>
        {quote && <QuoteDetails quote={quote} />}
        <RevisionHistory revisions={revisions} />
        {accepting ? (
          <ActionForm action={submitQuote}>
            <input type="hidden" name="rfqId" value={rfq.id} />
            <div className="grid gap-4 sm:grid-cols-2">
              <label className={label}>
                Currency
                <select name="currency" required defaultValue={quote?.currency ?? ""} className={field}>
                  <option value="">Choose a currency</option>
                  {currencies.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label className={label}>
                Total price
                <input name="amount" inputMode="decimal" required defaultValue={quote?.amount} className={field} />
              </label>
            </div>
            <label className={label}>
              Valid until
              <input name="validUntil" type="date" required defaultValue={quote?.validUntil ?? ""} className={field} />
            </label>
            <label className={label}>
              Notes (optional)
              <textarea name="notes" rows={4} maxLength={2000} defaultValue={quote?.notes ?? ""} className={field} />
            </label>
            <button type="submit" className={`${buttonPrimary} justify-self-start`}>
              {quote ? "Revise quote" : "Send quote"}
            </button>
            <Notice text={messagingNotice} />
          </ActionForm>
        ) : (
          <p className="text-text-2">This request no longer accepts quotes.</p>
        )}
      </section>

      <section className={section}>
        <h2 className={heading}>Messages with the buyer</h2>
        {buyerName && <p>Buyer: {buyerName}</p>}
        <MessageList
          messages={messages}
          nameOf={(orgId) => (orgId === supplier.orgId ? "Your organisation" : (buyerName ?? "Buyer"))}
        />
        <MessageForm rfqId={rfq.id} supplierOrgId={supplier.orgId} lastId={last?.id} />
      </section>
    </SimplePage>
  );
}

export default function Page({ params }: PageProps<"/supplier/requests/[id]">) {
  return (
    <Suspense>
      <Request params={params} />
    </Suspense>
  );
}
