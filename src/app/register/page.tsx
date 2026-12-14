import type { Metadata } from "next";
import { Suspense } from "react";
import { getUpcoming } from "@/lib/calendar";
import { wrap } from "@/components/ui";
import { pageMeta } from "@/lib/seo";
import { RegistrationForm } from "./[course]/registration-form";

export const metadata: Metadata = pageMeta({
  title: "Course registration",
  description:
    "Register for an AUK Marine and Mining training workshop. Choose your course and start date.",
  path: "/register",
});

async function Form() {
  return <RegistrationForm dates={await getUpcoming()} />;
}

export default function Page() {
  return (
    <div className={`${wrap} py-16`}>
      <div className="max-w-2xl">
        <Suspense fallback={<p>Loading the form...</p>}>
          <Form />
        </Suspense>
      </div>
    </div>
  );
}
