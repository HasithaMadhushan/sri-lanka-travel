import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { z } from "zod";
import { cachePublicContent } from "@/lib/public-cache";
import { database } from "@/lib/db";

const optionalHttps = z.union([z.literal(""), z.url({ protocol: /^https$/ })]).default("");

export const siteSeoSchema = z.object({
  title: z.string().trim().max(120).default(""),
  description: z.string().trim().max(350).default(""),
  canonical: optionalHttps,
  image: optionalHttps,
  socialTitle: z.string().trim().max(120).default(""),
  socialDescription: z.string().trim().max(350).default(""),
});

const readSettings = cachePublicContent("travel-seo-v1", async () => {
  const record = process.env.DATABASE_URL
    ? await database().siteSetting.findUnique({ where: { key: "seo" } })
    : null;
  return siteSeoSchema.safeParse(record?.value ?? {}).data ?? siteSeoSchema.parse({});
});

export const getSiteSeo = cache(async () => {
  await connection();
  return readSettings();
});
