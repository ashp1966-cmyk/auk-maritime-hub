// Shared by pages and actions, so no server imports here.
export const currencies = ["USD", "EUR", "ZAR", "GBP", "NGN", "AED"] as const;

// StatusBadge key for a supplier's quote, or for none.
export const quoteState = (status: string | null | undefined) =>
  !status ? "no_quote" : status === "accepted" ? "awarded" : status === "declined" ? "not_awarded" : status;

export const formatAmount = (amount: string) =>
  new Intl.NumberFormat("en-ZA", { minimumFractionDigits: 2 }).format(Number(amount));

export const formatTime = (value: Date) =>
  new Intl.DateTimeFormat("en-ZA", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Johannesburg",
  }).format(value);
