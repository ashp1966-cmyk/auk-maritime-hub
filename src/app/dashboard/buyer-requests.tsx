import Link from "next/link";
import { StatusBadge } from "@/components/status-badge";
import { buttonPrimary, card } from "@/components/ui";
import { Unread } from "@/components/unread";
import { formatDate } from "@/lib/documents";
import { getUnread, unreadTotal } from "@/lib/messages";
import { getActorId, getBuyerRfqs } from "@/lib/rfq";

// orgId must come from syncActiveOrg, never from the request.
export async function BuyerRequests({ orgId }: { orgId: string }) {
  const [rows, userId] = await Promise.all([getBuyerRfqs(orgId), getActorId()]);
  const unread = userId ? await getUnread(userId, orgId, "buyer") : new Map<string, number>();

  return (
    <section className={`${card} grid max-w-xl gap-3 p-6`}>
      <h2 className="text-xl font-bold text-ink">Requests for quote</h2>
      <p>
        <Unread count={unreadTotal(unread)} />
      </p>
      <Link href="/buyer/rfqs/new" className={`${buttonPrimary} justify-self-start`}>
        New request
      </Link>
      {rows.length === 0 && <p className="text-text-2">No requests yet.</p>}
      <ul className="grid gap-3">
        {rows.map((rfq) => (
          <li key={rfq.id} className="flex flex-wrap items-center gap-3 border-t border-border pt-3">
            <Link href={`/buyer/rfqs/${rfq.id}`} className="text-sea underline">
              {rfq.title}
            </Link>
            <StatusBadge status={rfq.status} />
            <Unread count={unread.get(rfq.id) ?? 0} />
            <span className="text-sm text-text-2">
              {rfq.category}, deadline {formatDate(rfq.deadline)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
