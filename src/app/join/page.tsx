import type { Metadata } from "next";
import Link from "next/link";
import { SimplePage } from "@/components/simple-page";
import { buttonPrimary, buttonSecondary, card } from "@/components/ui";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Join the marketplace",
  description: "Join the AUK Maritime Hub marketplace as a buyer of maritime services or as a supplier.",
  path: "/join",
});

const roles = [
  {
    role: "buyer",
    title: "I want to buy services",
    text: "Post a request for inspections, training, chartering support and more, then compare quotes from suppliers.",
    steps: ["Create your account", "Set up your organisation as a buyer", "Post a request and receive quotes"],
    cta: "Join as a buyer",
    style: buttonPrimary,
  },
  {
    role: "supplier",
    title: "I want to sell services",
    text: "List your company in the supplier directory, get verified by tier and quote on buyers' requests.",
    steps: ["Create your account", "Set up your organisation as a supplier", "Complete onboarding for verification"],
    cta: "Join as a supplier",
    style: buttonSecondary,
  },
];

export default function Page() {
  return (
    <SimplePage title="Join the marketplace">
      <p className="max-w-2xl">
        Choose how you will use the marketplace. You can browse the supplier directory without an account.
      </p>
      <div className="grid gap-4 md:grid-cols-2">
        {roles.map((r) => (
          <article key={r.role} className={`${card} grid content-start gap-3 p-6`}>
            <h2 className="text-xl font-bold text-ink">{r.title}</h2>
            <p>{r.text}</p>
            <ol className="list-decimal pl-5 text-sm text-text-2">
              {r.steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
            <Link href={`/sign-up?role=${r.role}`} className={`${r.style} justify-self-start`}>
              {r.cta}
            </Link>
          </article>
        ))}
      </div>
      <p className="text-sm text-text-2">
        Already have an account?{" "}
        <Link href="/sign-in" className="text-sea underline">
          Sign in
        </Link>
      </p>
    </SimplePage>
  );
}
