import type { Metadata } from "next";
import { termsOfUse } from "@/app/content-legal";
import { LegalDocument } from "@/components/legal-text";
import { SimplePage } from "@/components/simple-page";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Terms of use",
  description: "The terms for buyers and suppliers using the AUK Maritime Hub marketplace.",
  path: "/terms",
});

export default function TermsPage() {
  return (
    <SimplePage title="Terms of use">
      <LegalDocument blocks={termsOfUse} />
    </SimplePage>
  );
}
