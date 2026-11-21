import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { cachePublicContent } from "@/lib/public-cache";
import { database } from "@/lib/db";
import demoMedia from "@/lib/preview-media.json";
import { demoEnabled, previewEnabled } from "@/lib/preview";

const readGallery = cachePublicContent("travel-gallery-v1", async (preview: boolean) => {
  if (!process.env.DATABASE_URL) return [];
  return database().galleryImage.findMany({
    where: { published: true, ...(preview ? {} : { sample: false }) },
    select: { category: true, media: { select: { url: true, alt: true, width: true, height: true, caption: true } } },
    orderBy: [{ featured: "desc" }, { position: "asc" }, { id: "asc" }],
  });
});

const readTestimonials = cachePublicContent("travel-testimonials-v1", async (preview: boolean) => {
  if (!process.env.DATABASE_URL) return [];
  return database().testimonial.findMany({
    where: { published: true, OR: [{ approved: true, sample: false }, ...(preview ? [{ sample: true }] : [])] },
    select: { id: true, sample: true, rating: true, name: true, country: true, review: true, photo: { select: { url: true, alt: true, width: true, height: true } } }, orderBy: { createdAt: "desc" }, take: 6,
  });
});

export const getGallery = cache(async () => {
  await connection();
  if (demoEnabled()) return Object.values(demoMedia).map((media) => ({ category: media.category, media: { ...media, caption: media.alt } }));
  return readGallery(previewEnabled());
});

export const getTestimonials = cache(async () => {
  await connection();
  return readTestimonials(previewEnabled());
});
