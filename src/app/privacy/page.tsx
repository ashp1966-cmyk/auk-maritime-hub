import type { Metadata } from "next";
import { SimplePage } from "@/components/simple-page";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <SimplePage title="Privacy">
      <p>Draft. This page is a placeholder and has not been approved.</p>
      <p>
        <a href="https://www.auk-maritime.com/privacy-policy/" target="_blank" rel="noopener" className="text-sea underline">
          Read the privacy policy currently in force
        </a>{" "}
        on www.auk-maritime.com.
      </p>
      <p>
        Questions:{" "}
        <a href="mailto:info@auk-maritime.com" className="text-sea underline">
          info@auk-maritime.com
        </a>
      </p>
    </SimplePage>
  );
}
