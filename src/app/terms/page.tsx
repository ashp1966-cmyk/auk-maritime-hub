import type { Metadata } from "next";
import { SimplePage } from "@/components/simple-page";

export const metadata: Metadata = { title: "Terms" };

export default function TermsPage() {
  return (
    <SimplePage title="Terms">
      <p>Draft. This page is a placeholder and has not been approved.</p>
      <p>
        Questions:{" "}
        <a href="mailto:info@auk-maritime.com" className="text-sea underline">
          info@auk-maritime.com
        </a>
      </p>
    </SimplePage>
  );
}
