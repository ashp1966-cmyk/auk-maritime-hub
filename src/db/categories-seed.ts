import { getDb } from "./index";
import { categories } from "./schema";

// Upsert by slug: safe to re-run. Never deletes, and never changes an id or slug.
async function upsert(slug: string, name: string, sortOrder: number, parentId: string | null = null) {
  const [row] = await getDb()
    .insert(categories)
    .values({ slug, name, sortOrder, parentId })
    .onConflictDoUpdate({ target: categories.slug, set: { name, sortOrder, parentId, updatedAt: new Date() } })
    .returning({ id: categories.id });
  return row.id;
}

// In display order. "Other" stays last.
const topLevel = [
  ["inspections", "Inspections"],
  // Training sub-categories are TBC.
  ["training", "Training"],
  ["marine-surveys-and-audits", "Marine surveys and audits"],
  ["ship-risk-assessments", "Ship risk assessments"],
  ["coastal-and-port-risk-assessment", "Coastal and port risk assessment"],
  ["port-audits", "Port audits"],
  ["port-security-audits-and-training", "Port security audits and training"],
  ["port-optimisation", "Port optimisation"],
  ["chartering-and-brokerage", "Chartering and brokerage"],
  ["ship-support-and-port-services", "Ship support and port services"],
  ["freight-forwarding-and-logistics", "Freight forwarding and logistics"],
  ["crew-and-manning", "Crew and manning"],
  ["repairs-and-drydocking", "Repairs and drydocking"],
  ["bunkering-and-supplies", "Bunkering and supplies"],
  ["marine-consultancy-and-legal", "Marine consultancy and legal"],
  ["mining-services", "Mining services"],
  ["other", "Other"],
];

const inspectionChildren = [
  ["condition-assessment-survey", "Condition assessment survey"],
  ["pre-purchase-inspection", "Pre-purchase inspection"],
  ["technical-inspection", "Technical inspection"],
  ["rightship-preparation", "RightShip preparation"],
];

export async function seedCategories() {
  for (const [index, [slug, name]] of topLevel.entries()) {
    const id = await upsert(slug, name, index + 1);
    if (slug !== "inspections") continue;
    for (const [child, [childSlug, childName]] of inspectionChildren.entries()) {
      await upsert(childSlug, childName, child + 1, id);
    }
  }
  return getDb().$count(categories);
}
