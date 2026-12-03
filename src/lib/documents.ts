// Shared by server and client code, so no secrets or server imports here.
export const docTypes = {
  company_registration: "Company registration",
  tax_vat: "Tax or VAT number",
  insurance: "Insurance",
  cert_class: "Certificate: class",
  cert_iso: "Certificate: ISO",
  cert_teta: "Certificate: TETA",
  cert_other: "Certificate: other",
  trade_reference: "Trade reference",
} as const;

export type DocType = keyof typeof docTypes;
export const docTypeKeys = Object.keys(docTypes) as [DocType, ...DocType[]];
export const docTypeLabel = (type: string) => docTypes[type as DocType] ?? type;

// Minimum number of non-rejected documents of each type needed to submit.
export const requiredDocs: Partial<Record<DocType, number>> = {
  company_registration: 1,
  tax_vat: 1,
  insurance: 1,
  trade_reference: 2,
};

export const fileTypes: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
};
export const maxFileBytes = 10 * 1024 * 1024;

export const tiers = { listed: "Listed", verified: "Verified", auk_verified: "AUK verified" } as const;
export const profileStatuses = {
  draft: "Draft",
  pending: "Pending review",
  approved: "Approved",
  rejected: "Rejected",
} as const;

export const isEditable = (status: string) => status === "draft" || status === "rejected";
export const formatDate = (value: Date | null) => (value ? value.toISOString().slice(0, 10) : "");
