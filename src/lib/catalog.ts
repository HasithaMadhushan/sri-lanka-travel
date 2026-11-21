import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { cachePublicContent } from "@/lib/public-cache";
import { database } from "@/lib/db";
import { previewEnabled } from "@/lib/preview";

export const collections = {
  destinations: { title: "Destinations", intro: "Ancient cities, tea-covered hills and the shores of the Indian Ocean.", singular: "destination" },
  tours: { title: "Tour packages", intro: "Start with an itinerary and make the route your own.", singular: "tour" },
  experiences: { title: "Travel experiences", intro: "Choose how you want to experience the island.", singular: "experience" },
};
export type Collection = keyof typeof collections;

export function isCollection(key: string): key is Collection {
  return Object.hasOwn(collections, key);
}

function publicContent(preview: boolean) {
  return {
    published: true,
    archivedAt: null,
    ...(preview ? {} : { sample: false }),
  } as const;
}

const readCatalog = cachePublicContent("travel-catalog-v1", async (preview: boolean) => {
  const db = database();
  const visible = publicContent(preview);
  const [destinations, tours, experiences] = await Promise.all([
    db.destination.findMany({
      where: visible, include: { cover: true, images: { orderBy: { position: "asc" }, include: { media: true } } },
      orderBy: { title: "asc" },
    }),
    db.tour.findMany({
      where: visible,
      include: {
        cover: true,
        destinations: { where: { destination: visible }, orderBy: { position: "asc" }, include: { destination: true } },
        images: { orderBy: { position: "asc" }, include: { media: true } },
        itinerary: { orderBy: { day: "asc" } },
      },
      orderBy: { duration: "asc" },
    }),
    db.experience.findMany({
      where: visible, include: { cover: true, destinations: { where: visible }, tours: { where: visible } },
      orderBy: { title: "asc" },
    }),
  ]);
  return {
    destinations: destinations.map((entry) => ({ ...entry, updatedAt: entry.updatedAt.toISOString() })),
    tours: tours.map((entry) => ({ ...entry, price: entry.price?.toString() ?? null, updatedAt: entry.updatedAt.toISOString() })),
    experiences: experiences.map((entry) => ({ ...entry, updatedAt: entry.updatedAt.toISOString() })),
  };
});

export const getCatalog = cache(async () => {
  await connection();
  return readCatalog(previewEnabled());
});
