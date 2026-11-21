import "dotenv/config";
import { writeFile } from "node:fs/promises";
import { queryCatalog } from "../src/lib/catalog-query";
import { database } from "../src/lib/db";

async function exportCatalog() {
  if (process.env.PREVIEW_CONTENT !== "true" || process.env.VERCEL_ENV === "production") throw new Error("Use a seeded development database.");
  const result = await queryCatalog(true);
  const catalog = {
    destinations: result.destinations.filter(({ sample }) => sample),
    tours: result.tours.filter(({ sample }) => sample).map((entry) => ({
      ...entry, destinations: entry.destinations.filter(({ destination }) => destination.sample),
    })),
    experiences: result.experiences.filter(({ sample }) => sample).map((entry) => ({
      ...entry, destinations: entry.destinations.filter(({ sample }) => sample), tours: entry.tours.filter(({ sample }) => sample),
    })),
  };
  await writeFile("src/lib/demo-catalog.json", JSON.stringify(catalog) + "\n");
}

exportCatalog().finally(() => database().$disconnect()).catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
