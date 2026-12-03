import { MessageSquare } from "lucide-react";

export function Unread({ count }: { count: number }) {
  if (!count) return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-auk-sm bg-sky px-2 py-0.5 text-xs font-semibold text-ink">
      <MessageSquare aria-hidden className="size-3.5" />
      {count} unread {count === 1 ? "message" : "messages"}
    </span>
  );
}
