import type { Metadata } from "next";
import { SimplePage } from "@/components/simple-page";
import { card } from "@/components/ui";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Verification tiers",
  description: "What the Listed, Verified and AUK-Verified supplier tiers on the AUK Maritime Hub mean.",
  path: "/tiers",
});

const tiers = [
  {
    name: "Listed",
    text: "the supplier has submitted its company registration, tax or VAT number, insurance and two trade references, and AUK has approved the profile. AUK has not independently confirmed the documents.",
  },
  {
    name: "Verified",
    text: "AUK has checked the documents against independent sources, such as the company register and the insurer, and has contacted the trade references.",
  },
  {
    name: "AUK-Verified",
    text: "Verified, plus AUK has direct knowledge of the supplier's work, for example through past dealings, an inspection or an interview.",
  },
];

export default function TiersPage() {
  return (
    <SimplePage title="Verification tiers">
      <p className="max-w-3xl">
        AUK reviews every supplier before it is listed. The tier shows how far that review went. A tier is not a
        guarantee of quality, safety or financial strength. Buyers should still make their own checks.
      </p>
      <ul className={`${card} grid max-w-3xl gap-4 p-6`}>
        {tiers.map((tier) => (
          <li key={tier.name}>
            <strong className="text-ink">{tier.name}:</strong> {tier.text}
          </li>
        ))}
      </ul>
      <p className="max-w-3xl text-sm text-text-2">
        AUK also lists its own services on the Hub. Where AUK is a supplier it is shown as AUK and follows the same
        review.
      </p>
    </SimplePage>
  );
}
