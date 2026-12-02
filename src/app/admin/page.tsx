import { auth, currentUser } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SimplePage } from "@/components/simple-page";
import { isPlatformAdmin, syncUser } from "@/lib/auth";

export const metadata: Metadata = { robots: { index: false } };

// The heading sits inside the check so that non-admins see only the not-found page.
async function Admin() {
  await auth.protect();
  if (!isPlatformAdmin(await currentUser())) notFound();
  await syncUser();

  return (
    <SimplePage title="Admin">
      <p>Coming soon</p>
    </SimplePage>
  );
}

export default function Page() {
  return (
    <Suspense>
      <Admin />
    </Suspense>
  );
}
