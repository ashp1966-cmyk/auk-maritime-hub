import type { Metadata } from "next";
import { Suspense } from "react";
import { getUpcoming } from "@/lib/calendar";
import { SimplePage } from "@/components/simple-page";
import { pageMeta } from "@/lib/seo";
import { RegistrationForm } from "./[course]/registration-form";

export const metadata: Metadata = pageMeta({
  title: "Course registration",
  description: "Register for an AUK Marine and Mining training workshop. Choose your course and start date.",
  path: "/register",
});

async function Form() {
  return <RegistrationForm dates={await getUpcoming()} />;
}

export default function Page() {
  return (
    <SimplePage title="Course registration">
      <p className="max-w-2xl">Choose your course, then fill in your details. Dates and fees appear once you pick a course.</p>
      <div className="max-w-2xl">
        <Suspense fallback={<p>Loading the form...</p>}>
          <Form />
        </Suspense>
      </div>
    </SimplePage>
  );
}
