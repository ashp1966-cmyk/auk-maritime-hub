"use server";

import { redirect } from "next/navigation";
import { Resend } from "resend";
import { z } from "zod";
import type { ActionState } from "@/components/action-form";
import { getDb } from "@/db";
import { courseRegistrations } from "@/db/schema";
import { getUpcoming } from "@/lib/calendar";
import { contactModes, getCourse, heardFrom } from "@/lib/courses";

const text = (max: number) => z.string().trim().max(max);
const required = (max: number) => text(max).min(1, "Please fill in every field marked *.");
const optional = (max: number) => text(max).transform((v) => v || null);

const schema = z.object({
  course: z.string(),
  startDate: required(40),
  fullName: required(120),
  email: z.string().trim().max(200).email("Enter a valid e-mail address."),
  cell: required(40),
  idNumber: optional(30),
  contactMode: z.enum(contactModes),
  contactHandle: optional(120),
  qualification: required(200),
  physicalAddress: required(300),
  postalAddress: optional(300),
  gender: optional(40),
  race: optional(60),
  nextOfKin: required(300),
  homeLanguage: optional(60),
  occupation: required(200),
  heardFrom: z.enum(heardFrom).optional().catch(undefined),
  consent: z.literal("on", "Please tick the consent box to register."),
});

const notify = process.env.REGISTRATION_NOTIFY_TO || "training@auk-maritime.com";

export async function register(_: ActionState, form: FormData): Promise<ActionState> {
  // Bots fill the hidden field; answer as if it worked.
  if (form.get("website")) return { ok: "Thank you. Your registration has been received." };

  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Please check the form." };
  const d = parsed.data;
  const course = getCourse(d.course);
  if (!course) return { error: "This course is not open for registration." };
  const date = (await getUpcoming())[course.slug]?.find((x) => x.value === d.startDate);
  if (!date && d.startDate !== "notify") return { error: "Choose a start date." };
  const startLabel = date?.label ?? "Tell me the next date";

  try {
    await getDb()
      .insert(courseRegistrations)
      .values({
        course: course.slug,
        startDate: startLabel,
        fullName: d.fullName,
        email: d.email,
        cell: d.cell,
        idNumber: d.idNumber,
        contactMode: d.contactMode,
        contactHandle: d.contactHandle,
        qualification: d.qualification,
        physicalAddress: d.physicalAddress,
        postalAddress: d.postalAddress,
        gender: d.gender,
        race: d.race,
        nextOfKin: d.nextOfKin,
        homeLanguage: d.homeLanguage,
        occupation: d.occupation,
        heardFrom: d.heardFrom,
        consentAt: new Date(),
      });
  } catch {
    console.error("Could not save a registration");
    return { error: "We could not save your registration. Please try again, or e-mail training@auk-maritime.com." };
  }

  // Email is best effort: the registration is already saved.
  try {
    const key = process.env.RESEND_API_KEY;
    if (key) {
      const resend = new Resend(key);
      const from = process.env.EMAIL_FROM || "AUK Maritime Hub <onboarding@resend.dev>";
      const rows = [
        ["Course", course.title],
        ["Start", startLabel],
        ["Name", d.fullName],
        ["E-mail", d.email],
        ["Cell", d.cell],
        ["ID No.", d.idNumber ?? ""],
        ["Contact by", `${d.contactMode} ${d.contactHandle ?? ""}`],
        ["Qualification", d.qualification],
        ["Physical address", d.physicalAddress],
        ["Postal address", d.postalAddress ?? ""],
        ["Gender / race", `${d.gender ?? ""} / ${d.race ?? ""}`],
        ["Next of kin", d.nextOfKin],
        ["Home language", d.homeLanguage ?? ""],
        ["Occupation / company", d.occupation],
        ["Heard about us", d.heardFrom ?? ""],
      ];
      await resend.emails.send({
        from,
        to: [notify],
        replyTo: d.email,
        subject: `New registration: ${course.title}`,
        text: rows.map(([k, v]) => `${k}: ${v}`).join("\n"),
      });
      await resend.emails.send({
        from,
        to: [d.email],
        subject: `We received your registration: ${course.title}`,
        text: `Dear ${d.fullName},\n\nThank you for registering for ${course.title} (${startLabel}). AUK will contact you to confirm your place.${course.payLinks.filter((l) => l.url).map((l) => `\n\n${l.label}: ${l.url}`).join("")}\n\nAUK Marine and Mining (Pty) Ltd\ntraining@auk-maritime.com | +27 67 045 1672\n`,
      });
    }
  } catch {
    console.error("Could not send registration e-mail");
  }
  redirect(`/register/${course.slug}/thanks`);
}
