import type { Metadata } from "next";
import Link from "next/link";
import { SimplePage } from "@/components/simple-page";

export const metadata: Metadata = { title: "Marketplace" };

export default function Marketplace() {
  return (
    <SimplePage title="Marketplace">
      <p>
        <Link href="/suppliers" className="text-sea underline">
          Browse the supplier directory
        </Link>
      </p>
      <p>Quoting and messaging are coming soon.</p>
    </SimplePage>
  );
}
