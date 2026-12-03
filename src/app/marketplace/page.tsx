import type { Metadata } from "next";
import Link from "next/link";
import { SimplePage } from "@/components/simple-page";
import { buttonPrimary, buttonSecondary } from "@/components/ui";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Marketplace",
  description: "Post a request for quote to maritime suppliers, compare their quotes and award the work.",
  path: "/marketplace",
});

export default function Marketplace() {
  return (
    <SimplePage title="Marketplace">
      <ol className="grid max-w-2xl list-decimal gap-2 pl-5">
        <li>Buyers browse the supplier directory and post a request for quote.</li>
        <li>Suppliers send their quotes.</li>
        <li>Buyer and supplier message each other about the request.</li>
        <li>The buyer awards the work.</li>
      </ol>
      <p className="max-w-2xl">Contracts and payment are arranged directly between the parties, off this platform.</p>
      <p className="max-w-2xl">
        Anyone can browse the directory. Sign in to post a request, quote or send a message. The rest of the site is
        public.
      </p>
      <div className="flex flex-wrap gap-3">
        <Link href="/suppliers" className={buttonPrimary}>
          Browse the supplier directory
        </Link>
        <Link href="/sign-up" className={buttonSecondary}>
          Join the marketplace
        </Link>
      </div>
    </SimplePage>
  );
}
