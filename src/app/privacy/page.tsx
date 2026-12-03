import type { Metadata } from "next";
import { privacyPolicy } from "@/app/content-legal";
import { LegalDocument } from "@/components/legal-text";
import { SimplePage } from "@/components/simple-page";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Privacy policy",
  description: "How AUK Marine and Mining handles personal information on the AUK Maritime Hub, in line with POPIA.",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <SimplePage title="Privacy policy">
      <LegalDocument blocks={privacyPolicy} />
    </SimplePage>
  );
}
