import type { verificationDocs } from "@/db/schema";
import { docTypeLabel, formatDate } from "@/lib/documents";
import { StatusBadge } from "./status-badge";

type Doc = typeof verificationDocs.$inferSelect;

export function DocumentList({ docs, actions }: { docs: Doc[]; actions?: (doc: Doc) => React.ReactNode }) {
  if (!docs.length) return <p className="text-text-2">No documents yet.</p>;

  return (
    <ul className="grid gap-4">
      {docs.map((doc) => (
        <li key={doc.id} className="grid gap-2 border-t border-border pt-4">
          <p className="flex flex-wrap items-center gap-3">
            <strong>{docTypeLabel(doc.docType)}</strong>
            <StatusBadge status={doc.status} />
            <a href={`/documents/${doc.id}`} target="_blank" rel="noopener" className="text-sea underline">
              View
            </a>
          </p>
          <p className="text-sm text-text-2">
            Uploaded {formatDate(doc.createdAt)}
            {doc.expiresAt && `, expires ${formatDate(doc.expiresAt)}`}
          </p>
          {doc.status === "rejected" && doc.rejectionReason && (
            <p className="text-sm text-danger">Reason: {doc.rejectionReason}</p>
          )}
          {actions?.(doc)}
        </li>
      ))}
    </ul>
  );
}
