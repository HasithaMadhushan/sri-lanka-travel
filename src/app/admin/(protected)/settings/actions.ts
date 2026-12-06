"use server";

import { revalidatePath, updateTag } from "next/cache";
import { publicContentTag } from "@/lib/public-cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { database } from "@/lib/db";
import { getSite, websiteSettings } from "@/lib/site";

export async function saveWebsite(form: FormData) {
  const user = await requireStaff(true);
  const target = "/admin/settings";
  const read = (key: string) => String(form.get(key) ?? "").trim();
  const social = read("social").split("\n").filter((line) => line.trim()).map((line) => {
    const [label, url] = line.split("|", 2).map((part) => part.trim());
    return { label, url };
  });

  const fields = websiteSettings.pick({
    brand: true, heroTitle: true, heroCopy: true, about: true, footer: true,
    ctaTitle: true, ctaCopy: true, email: true, phone: true, whatsapp: true,
    social: true, privacy: true, terms: true,
  }).extend({
    brand: z.string().min(2).max(80),
    heroTitle: z.string().min(2).max(120),
    heroCopy: z.string().min(2).max(320),
    about: z.string().min(2).max(6000),
    footer: z.string().min(2).max(350),
    ctaTitle: z.string().min(2).max(120),
    ctaCopy: z.string().min(2).max(350),
    social: websiteSettings.shape.social.unwrap().max(12),
    privacy: z.string().max(18000).optional(),
    terms: z.string().max(18000).optional(),
  });
  const parsed = fields.safeParse({
    brand: read("brand"), heroTitle: read("heroTitle"), heroCopy: read("heroCopy"),
    about: read("about"), footer: read("footer"), ctaTitle: read("ctaTitle"), ctaCopy: read("ctaCopy"),
    email: read("email") || undefined, phone: read("phone") || undefined, whatsapp: read("whatsapp") || undefined,
    social, privacy: read("privacy") || undefined, terms: read("terms") || undefined,
  });
  if (!parsed.success) redirect(`${target}?result=invalid`);

  const db = database();
  const existing = await getSite();
  const heroId = read("heroImage");
  const brandMarkId = read("brandMark");
  const ids = [heroId, brandMarkId].filter(Boolean);
  const images = ids.length ? await db.media.findMany({
    where: { id: { in: ids } }, select: { id: true, url: true, width: true, height: true, alt: true },
  }) : [];
  const selected = (id: string) => {
    if (!id) return undefined;
    const image = images.find((entry) => entry.id === id);
    if (!image) redirect(`${target}?result=invalid`);
    const { url, width, height, alt } = image;
    return { url, width, height, alt };
  };
  const heroImage = selected(heroId) ?? (form.get("keepHero") === "yes" ? existing.heroImage : undefined);
  const brandMark = selected(brandMarkId);
  const value = { ...parsed.data, heroImage, brandMark };
  await db.$transaction([
    db.siteSetting.upsert({ where: { key: "website" }, create: { key: "website", value }, update: { value } }),
    db.activityLog.create({ data: { actorId: user.id, entity: "SiteSetting", entityId: "website", action: "Updated website content and contact details" } }),
  ]);
  updateTag(publicContentTag);
  revalidatePath("/", "layout");
  redirect(`${target}?result=saved`);
}
