import Link from "next/link";

// The visible disclaimers. Not part of the legal wording in content-legal.ts, so changing them
// does not ask users to accept again.
const wording = {
  supplier: (
    <>
      AUK reviews suppliers before listing them, but a tier is not a guarantee. Check a supplier&apos;s suitability before
      you contract. See{" "}
      <Link href="/tiers" className="text-sea underline">
        Verification tiers
      </Link>
      .
    </>
  ),
  request:
    "AUK passes your request to suppliers. Any contract and payment are agreed directly between you and the supplier, outside the Hub.",
  quote: "A quote is the supplier's offer, not AUK's. AUK is not a party to any agreement that follows.",
};

export function Disclaimer({ kind }: { kind: keyof typeof wording }) {
  return <p className="max-w-2xl text-sm text-text-2">{wording[kind]}</p>;
}
