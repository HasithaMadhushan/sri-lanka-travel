"use server";

import { revalidatePath, updateTag } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { requireStaff } from "@/lib/auth";
import { database } from "@/lib/db";
import { publicContentTag } from "@/lib/public-cache";
import { guideTranslationLanguages } from "@/lib/guide-languages";

const id = z.string().regex(/^[a-z0-9-]{1,80}$/);
const text = (max: number) => z.string().trim().min(1).max(max);
const schema = z.object({
  slug: z.string().min(2).max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  title: text(140),
  summary: text(350),
  body: text(20000),
  author: text(100),
  coverId: id.nullable(),
  destinationId: id.nullable(),
  published: z.boolean(),
});

export async function saveGuide(entryId: string, form: FormData) {
  const actor = await requireStaff(true);
  if (!id.safeParse(entryId).success) notFound();
  const path = `/admin/guides/${entryId}`;
  const db = database();
  const current = entryId === "new" ? null : await db.guide.findUnique({ where: { id: entryId } });
  if (!current && entryId !== "new") notFound();
  const read = (key: string) => String(form.get(key) ?? "");
  const parsed = schema.safeParse({
    slug: current?.publishedAt ? current.slug : read("slug"),
    title: read("title"),
    summary: read("summary"),
    body: read("body"),
    author: read("author"),
    coverId: read("coverId") || null,
    destinationId: read("destinationId") || null,
    published: form.has("published"),
  });
  if (!parsed.success) redirect(`${path}?result=invalid`);
  const values = parsed.data;
  let savedId: string;
  try {
    savedId = await db.$transaction(async (tx) => {
      const firstPublication = values.published ? new Date() : null;
      const entry = current
        ? await tx.guide.update({
          where: { id: entryId, updatedAt: current.updatedAt },
          data: { ...values, publishedAt: current.publishedAt ?? firstPublication },
        })
        : await tx.guide.create({ data: { ...values, publishedAt: firstPublication } });
      await tx.activityLog.create({
        data: { actorId: actor.id, entity: "guides", entityId: entry.id, action: "Saved travel guide" },
      });
      return entry.id;
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") redirect(`${path}?result=duplicate`);
      if (["P2003", "P2025"].includes(error.code)) redirect(`${path}?result=unavailable`);
    }
    throw error;
  }
  updateTag(publicContentTag);
  revalidatePath("/", "layout");
  revalidatePath("/sitemap.xml");
  redirect(`/admin/guides/${savedId}?result=saved`);
}

export async function saveGuideTranslation(guideId: string, language: string, form: FormData) {
  const actor = await requireStaff(true);
  if (!id.safeParse(guideId).success || !z.enum(guideTranslationLanguages).safeParse(language).success) notFound();
  const path = `/admin/guides/${guideId}`;
  const parsed = schema.pick({ title: true, summary: true, body: true, published: true }).safeParse({
    title: form.get("title"), summary: form.get("summary"), body: form.get("body"), published: form.has("published"),
  });
  if (!parsed.success) redirect(`${path}?result=translation-invalid#translations`);
  const values = parsed.data;
  try {
    await database().$transaction(async (tx) => {
      const key = { guideId, language };
      await tx.guideTranslation.upsert({
        where: { guideId_language: key },
        create: { ...key, ...values },
        update: values,
      });
      if (values.published) {
        await tx.guideTranslation.updateMany({ where: { ...key, publishedAt: null }, data: { publishedAt: new Date() } });
      }
      await tx.activityLog.create({
        data: { actorId: actor.id, entity: "guides", entityId: guideId, action: `Saved travel guide translation (${language})` },
      });
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && ["P2002", "P2003"].includes(error.code)) {
      redirect(`${path}?result=unavailable#translations`);
    }
    throw error;
  }
  updateTag(publicContentTag);
  revalidatePath("/", "layout");
  revalidatePath("/sitemap.xml");
  redirect(`${path}?result=translation-saved#translations`);
}
