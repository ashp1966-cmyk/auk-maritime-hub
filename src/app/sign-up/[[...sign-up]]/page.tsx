import { SignUp } from "@clerk/nextjs";
import type { Metadata } from "next";
import { Suspense } from "react";
import { wrap } from "@/components/ui";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Sign up",
  description: "Join the AUK Maritime Hub marketplace as a buyer or a supplier.",
  path: "/sign-up",
});

export default function Page() {
  return (
    <div className={`${wrap} flex justify-center py-12`}>
      <Suspense fallback={<p className="text-text-2">Loading</p>}>
        <SignUp />
      </Suspense>
    </div>
  );
}
