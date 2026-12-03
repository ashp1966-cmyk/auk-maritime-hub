import type { Metadata } from "next";
import { termsOfUse } from "@/app/content-legal";
import { LegalDocument } from "@/components/legal-text";
import { SimplePage } from "@/components/simple-page";

export const metadata: Metadata = {
  title: "Terms of use",
  description: "The terms for buyers and suppliers using the AUK Maritime Hub marketplace.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <SimplePage title="Terms of use">
      <LegalDocument blocks={termsOfUse} />
    </SimplePage>
  );
}
