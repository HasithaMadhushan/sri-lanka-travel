"use server";

import { revalidatePath, updateTag } from "next/cache";
import { publicContentTag } from "@/lib/public-cache";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { database } from "@/lib/db";
import { siteSeoSchema } from "@/lib/site-seo";

export async function saveSiteSeo(form: FormData) {
  const actor = await requireStaff(true);
  const parsed = siteSeoSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) redirect("/admin/seo?result=invalid");

  const db = database();
  await db.$transaction([
    db.siteSetting.upsert({
      where: { key: "seo" }, create: { key: "seo", value: parsed.data }, update: { value: parsed.data },
    }),
    db.activityLog.create({
      data: { actorId: actor.id, action: "Updated homepage SEO", entity: "SiteSetting", entityId: "seo" },
    }),
  ]);
  updateTag(publicContentTag);
  revalidatePath("/");
  revalidatePath("/sitemap.xml");
  redirect("/admin/seo?result=saved");
}
