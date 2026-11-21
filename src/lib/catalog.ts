import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { cachePublicContent } from "@/lib/public-cache";
import { queryCatalog } from "@/lib/catalog-query";
import snapshot from "@/lib/demo-catalog.json";
import { demoEnabled, previewEnabled } from "@/lib/preview";

export const collections = {
  destinations: { title: "Destinations", intro: "Ancient cities, tea-covered hills and the shores of the Indian Ocean.", singular: "destination" },
  tours: { title: "Tour packages", intro: "Start with an itinerary and make the route your own.", singular: "tour" },
  experiences: { title: "Travel experiences", intro: "Choose how you want to experience the island.", singular: "experience" },
};
export type Collection = keyof typeof collections;

export function isCollection(key: string): key is Collection {
  return Object.hasOwn(collections, key);
}

const readCatalog = cachePublicContent("travel-catalog-v1", queryCatalog);

export const getCatalog = cache(async () => {
  await connection();
  if (demoEnabled()) return snapshot as unknown as Awaited<ReturnType<typeof queryCatalog>>;
  return readCatalog(previewEnabled());
});
