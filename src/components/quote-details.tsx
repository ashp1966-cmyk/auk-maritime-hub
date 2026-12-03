import { formatAmount, formatTime } from "@/lib/quote-options";

type Quote = { amount: string; currency: string; validUntil: string | null; notes: string | null };

export function QuoteDetails({ quote }: { quote: Quote }) {
  const rows = [
    ["Total price", `${quote.currency} ${formatAmount(quote.amount)}`],
    ["Valid until", quote.validUntil],
    ["Notes", quote.notes],
  ];

  return (
    <dl className="grid gap-3">
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt className="text-sm font-semibold">{label}</dt>
          <dd className="break-words whitespace-pre-line">{value || "Not provided"}</dd>
        </div>
      ))}
    </dl>
  );
}

export function RevisionHistory({ revisions }: { revisions: (Quote & { revision: number; createdAt: Date })[] }) {
  if (revisions.length < 2) return null;
  return (
    <details>
      <summary className="cursor-pointer text-sea underline">Revision history ({revisions.length} versions)</summary>
      <ul className="mt-2 grid gap-2 text-sm">
        {revisions.map((r) => (
          <li key={r.revision} className="break-words border-t border-border pt-2">
            Version {r.revision}, {formatTime(r.createdAt)}: {r.currency} {formatAmount(r.amount)}, valid until{" "}
            {r.validUntil}
            {r.notes && <span className="block whitespace-pre-line text-text-2">{r.notes}</span>}
          </li>
        ))}
      </ul>
    </details>
  );
}
