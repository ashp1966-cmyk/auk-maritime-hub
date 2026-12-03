import { seedCategories } from "./categories-seed";

seedCategories()
  .then((count) => console.log(`categories: ${count}`))
  .catch((error) => {
    console.error(error instanceof Error ? error.name : "Seed failed");
    process.exit(1);
  });
