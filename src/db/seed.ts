import { getDb } from "./index";
import { categories } from "./schema";

async function upsert(slug: string, name: string, parentId: string | null = null) {
  const [row] = await getDb()
    .insert(categories)
    .values({ slug, name, parentId })
    .onConflictDoUpdate({ target: categories.slug, set: { name, parentId, updatedAt: new Date() } })
    .returning({ id: categories.id });
  return row.id;
}

async function main() {
  const inspections = await upsert("inspections", "Inspections");
  await upsert("condition-assessment-survey", "Condition assessment survey", inspections);
  await upsert("pre-purchase-inspection", "Pre-purchase inspection", inspections);
  await upsert("technical-inspection", "Technical inspection", inspections);
  await upsert("rightship-preparation", "RightShip preparation", inspections);
  // Training sub-categories are TBC.
  await upsert("training", "Training");
  console.log(`categories: ${await getDb().$count(categories)}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.name : "Seed failed");
  process.exit(1);
});
