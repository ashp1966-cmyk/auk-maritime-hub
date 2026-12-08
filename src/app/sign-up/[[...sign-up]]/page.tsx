import { SignUp } from "@clerk/nextjs";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { wrap } from "@/components/ui";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Sign up",
  description: "Join the AUK Maritime Hub marketplace as a buyer or a supplier.",
  path: "/sign-up",
});

const labels = { buyer: "a buyer", supplier: "a supplier" } as const;

async function Form({ searchParams }: Pick<PageProps<"/sign-up/[[...sign-up]]">, "searchParams">) {
  const raw = (await searchParams).role;
  const role = raw === "buyer" || raw === "supplier" ? raw : null;
  // After the account and the terms, the dashboard opens with this role already chosen.
  const after = `/accept?next=${encodeURIComponent(role ? `/dashboard?role=${role}` : "/dashboard")}`;
  return (
    <div className="grid justify-items-center gap-6">
      <div className="max-w-md text-center">
        <h1 className="text-2xl font-bold text-ink">{role ? `Join as ${labels[role]}` : "Join the marketplace"}</h1>
        <ol className="mt-2 list-decimal pl-5 text-left text-sm text-text-2">
          <li>Create your account below.</li>
          <li>Accept the terms and privacy policy.</li>
          <li>Set up your organisation{role ? ` as ${labels[role]}` : " as a buyer or a supplier"}.</li>
        </ol>
        {!role && (
          <p className="mt-2 text-sm">
            <Link href="/join" className="text-sea underline">
              Not sure which? See buyer and supplier options
            </Link>
          </p>
        )}
      </div>
      <SignUp forceRedirectUrl={after} signInForceRedirectUrl="/dashboard" />
    </div>
  );
}

export default function Page({ searchParams }: PageProps<"/sign-up/[[...sign-up]]">) {
  return (
    <div className={`${wrap} flex justify-center py-12`}>
      <Suspense fallback={<p className="text-text-2">Loading</p>}>
        <Form searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
