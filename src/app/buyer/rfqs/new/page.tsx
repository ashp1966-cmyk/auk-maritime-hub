import { auth } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SimplePage } from "@/components/simple-page";
import { card } from "@/components/ui";
import { getCategoryNames, getPublicSupplier } from "@/lib/directory";
import { getBuyer } from "@/lib/rfq";
import { RfqForm, type RfqDefaults } from "../../rfq-form";

export const metadata: Metadata = { title: "New request", robots: { index: false } };

async function NewRequest({ searchParams }: Pick<PageProps<"/buyer/rfqs/new">, "searchParams">) {
  await auth.protect();
  const buyer = await getBuyer();
  if (!buyer) {
    return (
      <p>
        Requests for quote are for buyer organisations. Create or switch to one on your{" "}
        <Link href="/dashboard" className="text-sea underline">
          dashboard
        </Link>
        , then try again.
      </p>
    );
  }

  const { supplier: id } = await searchParams;
  const supplier = typeof id === "string" ? await getPublicSupplier(id) : null;
  let defaults: RfqDefaults = {};
  if (supplier) {
    const [first] = await getCategoryNames([supplier.orgId]);
    defaults = { visibility: "targeted", suppliers: [supplier.orgId], categoryId: first?.id };
  }

  return (
    <section className={`${card} grid max-w-2xl gap-4 p-6`}>
      <p>
        Posting as <strong>{buyer.name}</strong>
      </p>
      {/* The key gives each supplier a fresh form, so that an earlier visit cannot keep its choices. */}
      <RfqForm key={supplier?.id ?? "blank"} defaults={defaults} />
    </section>
  );
}

export default function Page({ searchParams }: PageProps<"/buyer/rfqs/new">) {
  return (
    <SimplePage title="New request">
      <Suspense fallback={<p className="text-text-2">Loading</p>}>
        <NewRequest searchParams={searchParams} />
      </Suspense>
    </SimplePage>
  );
}
