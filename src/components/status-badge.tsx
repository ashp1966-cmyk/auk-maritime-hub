const styles: Record<string, [string, string]> = {
  draft: ["Draft", "text-text-2"],
  pending: ["Pending review", "text-warning"],
  approved: ["Approved", "text-success"],
  accepted: ["Accepted", "text-success"],
  rejected: ["Rejected", "text-danger"],
  open: ["Open", "text-success"],
  no_quote: ["No quote", "text-text-2"],
  submitted: ["Submitted", "text-sea"],
  not_awarded: ["Not awarded", "text-text-2"],
  awarded: ["Awarded", "text-sea"],
  closed: ["Closed", "text-text-2"],
  cancelled: ["Cancelled", "text-danger"],
};

export function StatusBadge({ status }: { status: string }) {
  const [label, colour] = styles[status] ?? [status, "text-text-2"];
  return <span className={`rounded-auk-sm border border-border px-2 py-0.5 text-xs font-semibold ${colour}`}>{label}</span>;
}
