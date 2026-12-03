import { formatDate } from "@/lib/documents";

type Rfq = {
  category: string;
  details: string | null;
  country: string | null;
  port: string | null;
  deadline: Date | null;
};

export function RfqDetails({ rfq }: { rfq: Rfq }) {
  const rows = [
    ["Category", rfq.category],
    ["Details", rfq.details],
    ["Country", rfq.country],
    ["Port", rfq.port],
    ["Response deadline", formatDate(rfq.deadline)],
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
