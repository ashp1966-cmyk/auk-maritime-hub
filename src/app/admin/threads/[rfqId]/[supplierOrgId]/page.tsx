import { auth } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SimplePage } from "@/components/simple-page";
import { MessageList } from "@/components/thread";
import { card } from "@/components/ui";
import { readThreadAsAdmin } from "@/lib/admin-thread";

export const metadata: Metadata = { robots: { index: false } };

type Props = PageProps<"/admin/threads/[rfqId]/[supplierOrgId]">;

async function Thread({ params }: Pick<Props, "params">) {
  await auth.protect();
  const { rfqId, supplierOrgId } = await params;
  const thread = await readThreadAsAdmin(rfqId, supplierOrgId);
  if (!thread) notFound();

  return (
    <SimplePage title={thread.title}>
      <p className="flex flex-wrap gap-3">
        Read only. This view is recorded.
        <Link href="/admin" className="text-sea underline">
          Back to admin
        </Link>
      </p>
      <section className={`${card} grid max-w-2xl gap-4 p-6`}>
        <MessageList messages={thread.messages} nameOf={(org) => thread.names.get(org) ?? "Organisation"} />
      </section>
    </SimplePage>
  );
}

export default function Page({ params }: Props) {
  return (
    <Suspense>
      <Thread params={params} />
    </Suspense>
  );
}
