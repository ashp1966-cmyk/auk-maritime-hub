import "server-only";
import { cacheLife } from "next/cache";
import { z } from "zod";
import { courses } from "./courses";

// The public calendar file. Edit it with ?edit=1 on the calendar page and upload it to the site.
const calendarUrl = process.env.WORKSHOPS_JSON_URL || "https://www.auk-maritime.com/workshops.json";

const entry = z.object({
  c: z.string(),
  s: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  e: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  st: z.string().optional(),
});
export type Workshop = z.infer<typeof entry>;

const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function label(s: string, e: string) {
  const [sy, sm, sd] = s.split("-").map(Number);
  const [ey, em, ed] = e.split("-").map(Number);
  if (sm === em && sy === ey) return `${sd} to ${ed} ${months[sm - 1]} ${sy}`;
  return `${sd} ${months[sm - 1]} to ${ed} ${months[em - 1]} ${ey}`;
}

// Upcoming workshops per course slug. Returns an empty list when the calendar cannot be read.
export async function getUpcoming(): Promise<Record<string, { value: string; label: string }[]>> {
  "use cache";
  cacheLife("minutes");
  const out: Record<string, { value: string; label: string }[]> = {};
  try {
    const res = await fetch(calendarUrl, { signal: AbortSignal.timeout(8_000) });
    if (!res.ok) throw new Error(String(res.status));
    const rows = z.array(entry).parse(await res.json());
    const today = new Date().toISOString().slice(0, 10);
    for (const r of rows.sort((a, b) => a.s.localeCompare(b.s))) {
      if (r.e < today || /cancel|full|closed/i.test(r.st ?? "")) continue;
      const course = courses.find((c) => c.code === r.c);
      if (course) (out[course.slug] ??= []).push({ value: r.s, label: label(r.s, r.e) });
    }
  } catch {
    console.error("Could not read the workshop calendar");
  }
  return out;
}
