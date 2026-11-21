"use server";

import { revalidatePath, updateTag } from "next/cache";
import { publicContentTag } from "@/lib/public-cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { database } from "@/lib/db";

const root = "/admin/testimonials";
const identifier = z.string().regex(/^[a-z0-9-]{1,80}$/);

export async function saveTestimonial(id: string, form: FormData) {
  const actor = await requireStaff(true);
  if (!identifier.safeParse(id).success) throw new Error("Invalid testimonial ID.");
  const parsed = z.object({
    name: z.string().trim().min(2).max(120), country: z.string().trim().min(2).max(100),
    review: z.string().trim().min(5).max(1800), rating: z.coerce.number().int().min(1).max(5),
    photoId: identifier.nullable(),
  }).safeParse({
    name: form.get("name"), country: form.get("country"), review: form.get("review"),
    rating: form.get("rating"), photoId: form.get("photoId") || null,
  });
  if (!parsed.success) redirect(`${root}/${id}?result=invalid`);
  const approved = form.has("approved");
  const sample = form.has("sample");
  const published = form.has("published");
  if (published && !approved && !sample) redirect(`${root}/${id}?result=approval`);
  const db = database();
  if (parsed.data.photoId && !(await db.media.findUnique({ where: { id: parsed.data.photoId }, select: { id: true } }))) {
    redirect(`${root}/${id}?result=invalid`);
  }
  const result = await db.$transaction(async (tx) => {
    const data = { ...parsed.data, approved, sample, published };
    const record = id === "new" ? await tx.testimonial.create({ data }) : await tx.testimonial.update({ where: { id }, data });
    await tx.activityLog.create({
      data: { actorId: actor.id, entity: "Testimonial", entityId: record.id, action: "Saved testimonial" },
    });
    return record.id;
  });
  updateTag(publicContentTag);
  revalidatePath("/");
  redirect(`${root}/${result}?result=saved`);
}
