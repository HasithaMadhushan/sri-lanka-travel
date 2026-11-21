import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { database } from "@/lib/db";
import { previewEnabled } from "@/lib/preview";

export const getGallery = cache(async () => {
  await connection();
  if (!process.env.DATABASE_URL) return [];
  return database().galleryImage.findMany({
    where: { published: true, ...(previewEnabled() ? {} : { sample: false }) },
    include: { media: true },
    orderBy: [{ featured: "desc" }, { position: "asc" }, { id: "asc" }],
  });
});

export const getTestimonials = cache(async () => {
  await connection();
  if (!process.env.DATABASE_URL) return [];
  return database().testimonial.findMany({
    where: { published: true, OR: [{ approved: true, sample: false }, ...(previewEnabled() ? [{ sample: true }] : [])] },
    include: { photo: true }, orderBy: { createdAt: "desc" }, take: 6,
  });
});
