import type { Metadata } from "next";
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

export default async function Page({ params }: PageProps<"/register/[course]">) {
  const course = getCourse((await params).course);
  if (!course) notFound();
  return (
    <SimplePage title={course.title}>
      <dl className="grid max-w-2xl gap-1 text-sm">
        <div><dt className="inline font-semibold text-ink">Programme: </dt><dd className="inline">{course.days} days</dd></div>
        <div><dt className="inline font-semibold text-ink">Mode: </dt><dd className="inline">{course.mode}</dd></div>
        {course.fee && <div><dt className="inline font-semibold text-ink">Fee: </dt><dd className="inline">{course.fee}</dd></div>}
        <div>
          <dt className="inline font-semibold text-ink">Dates: </dt>
          <dd className="inline">{course.dates.length ? course.dates.map((d) => d.label).join("; ") : "To be confirmed"}</dd>
        </div>
      </dl>
      <p className="max-w-2xl">{course.summary}</p>
      <div className="max-w-2xl">
        <RegistrationForm course={course} />
      </div>
    </SimplePage>
  );
}
