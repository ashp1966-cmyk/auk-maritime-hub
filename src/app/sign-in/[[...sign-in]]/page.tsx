import { SignIn } from "@clerk/nextjs";
import type { Metadata } from "next";
import { Suspense } from "react";
import { wrap } from "@/components/ui";

export const metadata: Metadata = { title: "Sign in" };

export default function Page() {
  return (
    <div className={`${wrap} grid justify-items-center gap-4 py-12`}>
      <p className="max-w-md text-center text-sm text-text-2">
        This sign-in is for the AUK marketplace only. Each AUK platform keeps its own login.
      </p>
      <Suspense fallback={<p className="text-text-2">Loading</p>}>
        <SignIn />
      </Suspense>
    </div>
  );
}
