import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { z } from "zod";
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

export const getSiteSeo = cache(async () => {
  await connection();
  const record = process.env.DATABASE_URL
    ? await database().siteSetting.findUnique({ where: { key: "seo" } })
    : null;
  return siteSeoSchema.safeParse(record?.value ?? {}).data ?? siteSeoSchema.parse({});
});
