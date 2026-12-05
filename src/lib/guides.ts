import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { database } from "@/lib/db";
import { demoEnabled } from "@/lib/preview";
import { cachePublicContent } from "@/lib/public-cache";

const visible = { published: true, publishedAt: { not: null } } as const;
const readHasGuides = cachePublicContent("travel-has-guides-v1", async () => (
  await database().guide.findFirst({ where: visible, select: { id: true } })
) !== null);
const readGuides = cachePublicContent("travel-guides-v1", async () => database().guide.findMany({
  where: visible,
  select: { slug: true, title: true, summary: true, cover: true, updatedAt: true },
  orderBy: [{ publishedAt: "desc" }, { slug: "asc" }],
}));
const readGuide = cachePublicContent("travel-guide-v1", async (slug: string) => database().guide.findFirst({
  where: { ...visible, slug },
  include: { cover: true, destination: { select: { slug: true, title: true, published: true, archivedAt: true, sample: true } } },
}));

export const getGuides = cache(async () => {
  await connection();
  return demoEnabled() ? [] : readGuides();
});

export const hasGuides = cache(async () => {
  await connection();
  return !demoEnabled() && readHasGuides();
});

export const getGuide = cache(async (slug: string) => {
  await connection();
  return demoEnabled() ? null : readGuide(slug);
});
