import { auth } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { collectionNotice, documentsConsent, listingConsent, signUpConsent } from "@/app/content-legal";
import { ActionForm } from "@/components/action-form";
import { ConsentBox, Notice } from "@/components/legal-text";
import { SimplePage } from "@/components/simple-page";
import { buttonPrimary, card } from "@/components/ui";
import { syncUser } from "@/lib/auth";
import { pendingDocuments } from "@/lib/legal";
import { acceptPending } from "./actions";
import { safeNext } from "./next-path";

export const metadata: Metadata = { title: "Before you continue", robots: { index: false } };

const wording = { terms_privacy: signUpConsent, supplier_documents: documentsConsent, public_listing: listingConsent };

async function Accept({ searchParams }: Pick<PageProps<"/accept">, "searchParams">) {
  const { userId } = await auth.protect();
  await syncUser();
  const next = safeNext((await searchParams).next);
  const pending = await pendingDocuments(userId);
  if (!pending.length) redirect(next);

  return (
    <section className={`${card} grid max-w-2xl gap-4 p-6`}>
      <ActionForm action={acceptPending}>
        <input type="hidden" name="next" value={next} />
        {pending.map((document) => (
          <ConsentBox key={document} name={document} text={wording[document]} />
        ))}
        <button type="submit" className={`${buttonPrimary} justify-self-start`}>
          Continue
        </button>
      </ActionForm>
      <Notice text={collectionNotice} />
    </section>
  );
}

export default function Page({ searchParams }: PageProps<"/accept">) {
  return (
    <SimplePage title="Before you continue">
      <Suspense fallback={<p className="text-text-2">Loading</p>}>
        <Accept searchParams={searchParams} />
      </Suspense>
    </SimplePage>
  );
}
