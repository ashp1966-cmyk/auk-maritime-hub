// Dev only. Creates four approved "[DEMO]" suppliers. Never run against the main database.
import { eq, inArray } from "drizzle-orm";
import { getDb } from "./index";
import { categories, orgs, supplierCategories, supplierProfiles } from "./schema";

type Demo = {
  name: string;
  tier: "listed" | "verified" | "auk_verified";
  countries: string[];
  ports: string[];
  slugs: string[];
};

const demos: Demo[] = [
  { name: "[DEMO] Harbour Survey Services", tier: "auk_verified", countries: ["South Africa"], ports: ["Durban", "Richards Bay"], slugs: ["condition-assessment-survey", "pre-purchase-inspection"] },
  { name: "[DEMO] Cape Technical Inspectors", tier: "verified", countries: ["South Africa", "Namibia"], ports: ["Cape Town", "Walvis Bay"], slugs: ["technical-inspection"] },
  { name: "[DEMO] Indian Ocean Vetting", tier: "listed", countries: ["Mozambique"], ports: ["Maputo", "Beira"], slugs: ["rightship-preparation", "technical-inspection"] },
  { name: "[DEMO] Seafarer Training Partners", tier: "listed", countries: ["South Africa"], ports: ["Durban"], slugs: ["training"] },
];

async function main() {
  if (process.env.ALLOW_DEMO_SEED !== "1" || process.env.VERCEL_ENV === "production") {
    throw new Error("Refusing to seed demo data. Set ALLOW_DEMO_SEED=1 on a development database only.");
  }
  const db = getDb();
  for (const [index, demo] of demos.entries()) {
    const found = await db.select({ id: categories.id }).from(categories).where(inArray(categories.slug, demo.slugs));
    if (found.length !== demo.slugs.length) throw new Error("Categories are missing. Run npm run db:seed first.");

    const [org] = await db
      .insert(orgs)
      .values({ clerkOrgId: `demo_org_${index + 1}`, type: "supplier", name: demo.name })
      .onConflictDoUpdate({ target: orgs.clerkOrgId, set: { name: demo.name, updatedAt: new Date() } })
      .returning({ id: orgs.id });
    const profile = {
      tier: demo.tier,
      status: "approved" as const,
      summary: "Demonstration profile for testing. Not a real company.",
      website: "https://example.com",
      countries: demo.countries,
      ports: demo.ports,
    };
    await db
      .insert(supplierProfiles)
      .values({ orgId: org.id, ...profile })
      .onConflictDoUpdate({ target: supplierProfiles.orgId, set: { ...profile, updatedAt: new Date() } });
    await db.delete(supplierCategories).where(eq(supplierCategories.orgId, org.id));
    await db.insert(supplierCategories).values(found.map((c) => ({ orgId: org.id, categoryId: c.id })));
  }
  console.log(`demo suppliers: ${demos.length}`);
}

main().catch((error) => {
  // Our own messages only: driver errors could carry connection details.
  console.error(error instanceof Error && error.constructor === Error ? error.message : "Demo seed failed");
  process.exit(1);
});
