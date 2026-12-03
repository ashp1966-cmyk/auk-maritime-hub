import { auth } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SimplePage } from "@/components/simple-page";
import { MessageForm, MessageList } from "@/components/thread";
import { card } from "@/components/ui";
import { getMessages, getThread, getThreadSuppliers, markRead } from "@/lib/messages";
import { getActorId } from "@/lib/rfq";

export const metadata: Metadata = { title: "Messages", robots: { index: false } };

type Props = PageProps<"/buyer/rfqs/[id]/messages/[supplierOrgId]">;

async function Messages({ params }: Pick<Props, "params">) {
  await auth.protect();
  const { id, supplierOrgId } = await params;
  const thread = await getThread(id, supplierOrgId);
  if (thread?.side !== "buyer") notFound();

  const [messages, suppliers, userId] = await Promise.all([
    getMessages(thread.rfqId, thread.supplierOrgId),
    getThreadSuppliers(thread.orgId, thread.rfqId, null),
    getActorId(),
  ]);
  const supplier = suppliers.find((s) => s.org_id === thread.supplierOrgId)?.name ?? "Supplier";
  const last = messages.at(-1);
  if (userId && last) await markRead(userId, thread, last.id);

  return (
    <SimplePage title={`Messages with ${supplier}`}>
      <p>
        <Link href={`/buyer/rfqs/${thread.rfqId}`} className="text-sea underline">
          Back to {thread.rfqTitle}
        </Link>
      </p>
      <section className={`${card} grid max-w-2xl gap-4 p-6`}>
        <MessageList messages={messages} nameOf={(org) => (org === thread.orgId ? "Your organisation" : supplier)} />
        <MessageForm rfqId={thread.rfqId} supplierOrgId={thread.supplierOrgId} lastId={last?.id} />
      </section>
    </SimplePage>
  );
}

export default function Page({ params }: Props) {
  return (
    <Suspense>
      <Messages params={params} />
    </Suspense>
  );
}
