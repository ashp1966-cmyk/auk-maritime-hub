import type { supplierProfiles } from "@/db/schema";

export function ProfileDetails({
  profile,
  categories,
}: {
  profile: typeof supplierProfiles.$inferSelect;
  categories: { name: string }[];
}) {
  const rows = [
    ["Summary", profile.summary],
    ["Website", profile.website],
    ["Countries served", profile.countries.join(", ")],
    ["Ports served", profile.ports.join(", ")],
    ["Service categories", categories.map((c) => c.name).join(", ")],
  ];

  return (
    <dl className="grid gap-3">
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt className="text-sm font-semibold">{label}</dt>
          <dd className="break-words whitespace-pre-line">{value || "Not provided"}</dd>
        </div>
      ))}
    </dl>
  );
}
