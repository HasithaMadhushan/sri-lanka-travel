import "server-only";
import { connection } from "next/server";
import { cache } from "react";
import { z } from "zod";
import { cachePublicContent } from "@/lib/public-cache";
import demoMedia from "@/lib/preview-media.json";
import { demoEnabled } from "@/lib/preview";
import { database } from "@/lib/db";

const media = z.object({ url: z.string(), alt: z.string(), width: z.number().int().positive(), height: z.number().int().positive() });
export const websiteSettings = z.object({
  brand: z.string().default("Serendib Trails"),
  brandMark: media.optional(),
  heroTitle: z.string().default("Sri Lanka, at your own pace."),
  heroCopy: z.string().default("From ancient kingdoms to tea country and the Indian Ocean. Find the places you want to linger, then make the journey yours."),
  heroImage: media.optional(),
  about: z.string().default("A journey through Sri Lanka can move from an ancient city to a hill-country railway and an Indian Ocean beach. Start with a route that fits your dates, interests and the pace you enjoy."),
  footer: z.string().default("Tailor-made journeys through Sri Lanka."),
  ctaTitle: z.string().default("Your Sri Lankan adventure starts here."),
  ctaCopy: z.string().default("Tell us what draws you to the island and how you want to travel."),
  email: z.email().optional(),
  phone: z.string().regex(/^\+?[\d ().-]{7,30}$/).optional(),
  whatsapp: z.string().regex(/^\+?[1-9]\d{7,14}$/).optional(),
  social: z.array(z.object({ label: z.string(), url: z.url({ protocol: /^https$/ }) })).default([]),
  privacy: z.string().optional(),
  terms: z.string().optional(),
});

const readSettings = cachePublicContent("travel-website-v1", async () => {
  const record = process.env.DATABASE_URL
    ? await database().siteSetting.findUnique({ where: { key: "website" } })
    : null;
  return z.object({ ...websiteSettings.shape }).partial().safeParse(record?.value ?? {}).success
    ? websiteSettings.parse(record?.value ?? {})
    : websiteSettings.parse({});
});

export const getSite = cache(async () => {
  await connection();
  if (demoEnabled()) return websiteSettings.parse({ heroImage: demoMedia.sigiriya });
  return readSettings();
});
