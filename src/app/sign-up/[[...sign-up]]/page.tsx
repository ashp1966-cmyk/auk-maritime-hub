import { SignUp } from "@clerk/nextjs";
import type { Metadata } from "next";
import { Suspense } from "react";
import { wrap } from "@/components/ui";

export const metadata: Metadata = { title: "Sign up" };

export default function Page() {
  return (
    <div className={`${wrap} flex justify-center py-12`}>
      <Suspense fallback={<p className="text-text-2">Loading</p>}>
        <SignUp />
      </Suspense>
    </div>
  );
}
