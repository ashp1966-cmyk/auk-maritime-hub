import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SimplePage } from "@/components/simple-page";
import { buttonPrimary } from "@/components/ui";
import { courses, getCourse } from "@/lib/courses";
import { privateMetadata } from "@/lib/seo";

export const metadata: Metadata = privateMetadata;

export function generateStaticParams() {
  return courses.map((c) => ({ course: c.slug }));
}

export default async function Page({
  params,
}: PageProps<"/register/[course]/thanks">) {
  const course = getCourse((await params).course);
  if (!course) notFound();
  const links = course.payLinks.filter((l) => l.url.startsWith("https://"));
  return (
    <SimplePage title="Registration received">
      <p className="max-w-2xl">
        Thank you for registering for <strong>{course.title}</strong>. A
        confirmation has been sent to your e-mail address and AUK will contact
        you to confirm your place.
      </p>
      {links.length ? (
        <div className="grid max-w-2xl gap-3">
          <p>
            To secure your place, pay by credit or debit card through PayFast:
          </p>
          <div className="flex flex-wrap gap-3">
            {links.map((l) => (
              <a key={l.url} href={l.url} className={buttonPrimary}>
                {l.label}
              </a>
            ))}
          </div>
        </div>
      ) : (
        <p className="max-w-2xl">
          Payment details will be sent to you with your confirmation.
        </p>
      )}
    </SimplePage>
  );
}
