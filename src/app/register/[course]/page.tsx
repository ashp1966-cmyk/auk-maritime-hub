import type { Metadata } from "next";
import { Suspense } from "react";
import { getUpcoming } from "@/lib/calendar";
import { notFound } from "next/navigation";
import { SimplePage } from "@/components/simple-page";
import { courses, getCourse } from "@/lib/courses";
import { pageMeta } from "@/lib/seo";
import { RegistrationForm } from "./registration-form";

export function generateStaticParams() {
  return courses.map((c) => ({ course: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/register/[course]">): Promise<Metadata> {
  const course = getCourse((await params).course);
  return pageMeta({
    title: course ? `Register: ${course.title}` : "Course registration",
    description: course?.summary ?? "Register for an AUK course.",
    path: `/register/${course?.slug ?? ""}`,
  });
}

async function Form({ initial }: { initial: string }) {
  return <RegistrationForm initial={initial} dates={await getUpcoming()} />;
}

// The same form as /register, with this course already chosen. The learner can still change it.
export default async function Page({ params }: PageProps<"/register/[course]">) {
  const course = getCourse((await params).course);
  if (!course) notFound();
  return (
    <SimplePage title={`Register: ${course.title}`}>
      <div className="max-w-2xl">
        <Suspense fallback={<p>Loading the form...</p>}>
          <Form initial={course.slug} />
        </Suspense>
      </div>
    </SimplePage>
  );
}
