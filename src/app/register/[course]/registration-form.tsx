"use client";

import { useState } from "react";
import { ActionForm } from "@/components/action-form";
import { buttonPrimary, field } from "@/components/ui";
import { contactModes, courses, heardFrom, type Course } from "@/lib/courses";
import { register } from "./actions";

function Label({
  text,
  children,
  req,
}: {
  text: string;
  children: React.ReactNode;
  req?: boolean;
}) {
  return (
    <label className="grid gap-1 text-sm font-semibold text-ink">
      <span>
        {text}
        {req && " *"}
      </span>
      {children}
    </label>
  );
}

type Dates = Record<string, { value: string; label: string }[]>;

export function RegistrationForm({
  initial,
  dates,
}: {
  initial?: string;
  dates: Dates;
}) {
  const [slug, setSlug] = useState(initial ?? "");
  const course: Course | undefined = courses.find((c) => c.slug === slug);
  return (
    <div className="grid gap-4">
      <h1 className="text-3xl font-bold text-ink">
        {course ? `Register: ${course.title}` : "Course registration"}
      </h1>
      {!course && (
        <p>
          Choose your course, then fill in your details. Dates and fees appear
          once you pick a course.
        </p>
      )}
      <ActionForm action={register}>
        <Label text="Course" req>
          <select
            name="course"
            required
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            className={field}
          >
            <option value="" disabled>
              Choose a course
            </option>
            {courses.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.title}
              </option>
            ))}
          </select>
        </Label>
        {course && (
          <div className="grid gap-1 rounded-auk-sm border border-border bg-sky p-3 text-sm">
            <p>
              <strong>{course.length}</strong>. {course.mode}
            </p>
            {course.fee && <p>Fee: {course.fee}</p>}
            <p>{course.summary}</p>
          {course.details && (
            <details className="mt-1">
              <summary className="cursor-pointer font-semibold text-ink">Course details</summary>
              <div className="mt-2 grid gap-3">
                <div>
                  <p className="font-semibold text-ink">By the end of the course you can</p>
                  <ul className="list-disc pl-5">
                    {course.details.outcomes.map((o) => (
                      <li key={o}>{o}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="font-semibold text-ink">Topics, day by day</p>
                  <ol className="list-decimal pl-5">
                    {course.details.days.map((d) => (
                      <li key={d.title}>
                        <strong>{d.title}.</strong> {d.topics}
                      </li>
                    ))}
                  </ol>
                </div>
                <div>
                  <p className="font-semibold text-ink">Who it is for</p>
                  <ul className="list-disc pl-5">
                    {course.details.audience.map((a) => (
                      <li key={a}>{a}</li>
                    ))}
                  </ul>
                </div>
                <p>Taught by expert facilitators, with close coaching and mentoring throughout.</p>
              </div>
            </details>
          )}
          </div>
        )}
        {/* Honeypot: hidden from people. */}
        <input
          name="website"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden
          className="hidden"
        />
        <Label text="Start date" req>
          <select
            key={slug}
            name="startDate"
            required
            className={field}
            defaultValue=""
          >
            <option value="" disabled>
              Choose
            </option>
            {(dates[slug] ?? []).map((d) => (
              <option key={d.value} value={d.value}>
                {d.label}
              </option>
            ))}
            <option value="notify">Tell me the next date</option>
          </select>
        </Label>
        <Label text="Full name" req>
          <input
            name="fullName"
            required
            maxLength={120}
            autoComplete="name"
            className={field}
          />
        </Label>
        <div className="grid gap-4 sm:grid-cols-2">
          <Label text="E-mail address" req>
            <input
              name="email"
              type="email"
              required
              maxLength={200}
              autoComplete="email"
              className={field}
            />
          </Label>
          <Label text="Cell number (with country code)" req>
            <input
              name="cell"
              type="tel"
              required
              maxLength={40}
              autoComplete="tel"
              className={field}
            />
          </Label>
        </div>
        <Label text="ID or passport No.">
          <input name="idNumber" maxLength={30} className={field} />
        </Label>
        <div className="grid gap-4 sm:grid-cols-2">
          <Label text="Mode of contact" req>
            <select
              name="contactMode"
              required
              className={field}
              defaultValue="WhatsApp"
            >
              {contactModes.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </Label>
          <Label text="Skype, WhatsApp or Messenger ID">
            <input name="contactHandle" maxLength={120} className={field} />
          </Label>
        </div>
        <Label text="Highest qualification" req>
          <input
            name="qualification"
            required
            maxLength={200}
            className={field}
          />
        </Label>
        <Label text="Physical address" req>
          <textarea
            name="physicalAddress"
            required
            maxLength={300}
            rows={2}
            className={field}
          />
        </Label>
        <Label text="Postal address">
          <textarea
            name="postalAddress"
            maxLength={300}
            rows={2}
            className={field}
          />
        </Label>
        <div className="grid gap-4 sm:grid-cols-2">
          <Label text="Gender (optional)">
            <input name="gender" maxLength={40} className={field} />
          </Label>
          <Label text="Race (optional)">
            <input name="race" maxLength={60} className={field} />
          </Label>
        </div>
        <Label
          text="Next of kin or alternate contact (name, relationship, phone)"
          req
        >
          <textarea
            name="nextOfKin"
            required
            maxLength={300}
            rows={2}
            className={field}
          />
        </Label>
        <div className="grid gap-4 sm:grid-cols-2">
          <Label text="Home language">
            <input name="homeLanguage" maxLength={60} className={field} />
          </Label>
          <Label text="Occupation and company" req>
            <input
              name="occupation"
              required
              maxLength={200}
              className={field}
            />
          </Label>
        </div>
        <Label text="How did you hear about us?">
          <select name="heardFrom" className={field} defaultValue="">
            <option value="">Choose</option>
            {heardFrom.map((h) => (
              <option key={h}>{h}</option>
            ))}
          </select>
        </Label>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" name="consent" required className="mt-1" />
          <span>
            I agree that AUK Marine and Mining (Pty) Ltd may use these details
            to process my registration and contact me about this course (POPIA).
            I have read the{" "}
            <a href="/privacy" className="underline">
              privacy notice
            </a>
            .
          </span>
        </label>
        <button type="submit" className={`${buttonPrimary} justify-self-start`}>
          Submit registration
        </button>
      </ActionForm>
    </div>
  );
}
