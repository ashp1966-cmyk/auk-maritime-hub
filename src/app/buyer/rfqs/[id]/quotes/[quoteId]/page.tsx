import { auth } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ActionForm } from "@/components/action-form";
import { QuoteDetails, RevisionHistory } from "@/components/quote-details";
import { SimplePage } from "@/components/simple-page";
import { StatusBadge } from "@/components/status-badge";
import { buttonPrimary, card } from "@/components/ui";
import { formatTime, quoteState } from "@/lib/quote-options";
import { getBuyerQuote, getRevisions } from "@/lib/quotes";
import { getBuyer, getBuyerRfq } from "@/lib/rfq";
import { awardQuote } from "../../../../actions";

export const metadata: Metadata = { title: "Quote", robots: { index: false } };

type Props = PageProps<"/buyer/rfqs/[id]/quotes/[quoteId]">;

async function Quote({ params }: Pick<Props, "params">) {
  await auth.protect();
  const buyer = await getBuyer();
  const { id, quoteId } = await params;
  const rfq = buyer && (await getBuyerRfq(buyer.orgId, id));
  const quote = buyer && rfq && (await getBuyerQuote(buyer.orgId, rfq.id, quoteId));
  if (!buyer || !rfq || !quote) notFound();
  const revisions = await getRevisions(quote.id);

  return (
    <SimplePage title={`Quote from ${quote.supplier}`}>
      <p className="flex flex-wrap items-center gap-3">
        <StatusBadge status={quoteState(quote.status)} />
        <Link href={`/buyer/rfqs/${rfq.id}`} className="text-sea underline">
          Back to {rfq.title}
        </Link>
        <Link
          href={`/buyer/rfqs/${rfq.id}/messages/${quote.supplierOrgId}`}
          prefetch={false}
          className="text-sea underline"
        >
          Messages with this supplier
        </Link>
      </p>
      <section className={`${card} grid max-w-2xl gap-4 p-6`}>
        <QuoteDetails quote={quote} />
        <p className="text-sm text-text-2">Submitted {formatTime(quote.submittedAt)}</p>
        <RevisionHistory revisions={revisions} />
        {rfq.status === "open" &&
          quote.status === "submitted" &&
          (buyer.isOrgAdmin ? (
            <ActionForm action={awardQuote}>
              <input type="hidden" name="rfqId" value={rfq.id} />
              <input type="hidden" name="quoteId" value={quote.id} />
              <p className="text-sm text-text-2">
                Awarding ends quoting and cannot be undone. Agree the contract off this platform.
              </p>
              <button type="submit" className={`${buttonPrimary} justify-self-start`}>
                Award this quote
              </button>
            </ActionForm>
          ) : (
            <p className="text-text-2">Only organisation admins can award a quote.</p>
          ))}
      </section>
    </SimplePage>
  );
}

export default function Page({ params }: Props) {
  return (
    <Suspense>
      <Quote params={params} />
    </Suspense>
  );
}
