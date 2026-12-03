import { messagingNotice } from "@/app/content-legal";
import { sendMessage } from "@/app/messages/actions";
import { formatTime } from "@/lib/quote-options";
import { ActionForm } from "./action-form";
import { Notice } from "./legal-text";
import { buttonSecondary, field } from "./ui";

type Message = { id: string; senderOrgId: string; body: string; createdAt: Date };

export function MessageList({ messages, nameOf }: { messages: Message[]; nameOf: (orgId: string) => string }) {
  if (!messages.length) return <p className="text-text-2">No messages yet.</p>;

  return (
    <ul className="grid gap-4">
      {messages.map((m) => (
        <li key={m.id} className="grid gap-1 border-t border-border pt-3">
          <p className="text-sm text-text-2">
            <strong>{nameOf(m.senderOrgId)}</strong>, {formatTime(m.createdAt)}
          </p>
          <p className="break-words whitespace-pre-wrap">{m.body}</p>
        </li>
      ))}
    </ul>
  );
}

// Render only after getThread has passed.
export function MessageForm({
  rfqId,
  supplierOrgId,
  lastId,
}: {
  rfqId: string;
  supplierOrgId: string;
  lastId?: string;
}) {
  return (
    // The key clears the box once the new message has arrived.
    <ActionForm key={lastId ?? "first"} action={sendMessage}>
      <input type="hidden" name="rfqId" value={rfqId} />
      <input type="hidden" name="supplierOrgId" value={supplierOrgId} />
      <p className="text-sm text-text-2">Keep contract and payment details off this platform until an award.</p>
      <label className="grid gap-1 text-sm font-semibold">
        Message
        <textarea name="body" rows={4} required maxLength={2000} className={field} />
      </label>
      <button type="submit" className={`${buttonSecondary} justify-self-start`}>
        Send message
      </button>
      <Notice text={messagingNotice} />
    </ActionForm>
  );
}
