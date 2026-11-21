import "server-only";
import { cache } from "react";
import { connection } from "next/server";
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

export function publicContent() {
  return {
    published: true,
    archivedAt: null,
    ...(previewEnabled() ? {} : { sample: false }),
  } as const;
}

export const getCatalog = cache(async () => {
  await connection();
  const db = database();
  const visible = publicContent();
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
  return { destinations, tours, experiences };
});
