import { tiers } from "@/lib/documents";

const styles = {
  listed: "border-border bg-surface text-text-2",
  verified: "border-sea bg-sky text-ink",
  auk_verified: "border-oxblood bg-oxblood text-white",
};

export function TierBadge({ tier }: { tier: keyof typeof tiers }) {
  return (
    <span className={`rounded-auk-sm border px-2 py-0.5 text-xs font-semibold ${styles[tier]}`}>{tiers[tier]}</span>
  );
}
