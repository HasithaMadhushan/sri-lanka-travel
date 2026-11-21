"use server";

import { revalidatePath, updateTag } from "next/cache";
import { publicContentTag } from "@/lib/public-cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { database } from "@/lib/db";
import { cloudinaryClient, photoFormat, uploadPhoto } from "@/lib/cloudinary";

const root = "/admin/gallery";
const identifier = z.string().regex(/^[a-z0-9-]{1,80}$/);

export async function saveGalleryPhoto(id: string, form: FormData) {
  const actor = await requireStaff(true);
  if (!identifier.safeParse(id).success) throw new Error("Invalid gallery entry.");
  const path = `${root}/${id}`;
  const read = (key: string) => String(form.get(key) || "").trim();
  const parsed = z.object({
    category: z.string().min(1).max(80), alt: z.string().min(2).max(180), caption: z.string().max(350),
    source: z.union([z.literal(""), z.url({ protocol: /^https$/ })]), license: z.string().max(120), attribution: z.string().max(250),
    position: z.coerce.number().int().min(0).max(100000),
  }).safeParse(Object.fromEntries(["category", "alt", "caption", "source", "license", "attribution", "position"].map((key) => [key, read(key)])));
  if (!parsed.success) redirect(`${path}?result=invalid`);

  const db = database();
  const { category, position, ...metadata } = parsed.data;
  const details = { category, position, featured: form.has("featured"), published: form.has("published"), sample: form.has("sample") };
  let savedId = id;
  if (id === "new") {
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0 || file.size > 3_000_000 || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) redirect(`${path}?result=invalid-photo`);
    const bytes = Buffer.from(await file.arrayBuffer());
    const format = photoFormat(bytes);
    if (!format || file.type !== (format === "jpg" ? "image/jpeg" : `image/${format}`)) redirect(`${path}?result=invalid-photo`);
    const client = cloudinaryClient();
    if (!client) redirect(`${path}?result=unconfigured`);
    let uploaded: Awaited<ReturnType<typeof uploadPhoto>> | undefined;
    try {
      uploaded = await uploadPhoto(client, bytes);
      const asset = uploaded;
      const url = new URL(asset.secure_url);
      const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
      if (url.origin !== "https://res.cloudinary.com" || !url.pathname.startsWith(`/${cloudName}/image/upload/`)
        || asset.resource_type !== "image" || asset.format !== format
        || !Number.isInteger(asset.width) || !Number.isInteger(asset.height) || asset.width < 1 || asset.height < 1
        || asset.width * asset.height > 30_000_000) throw new Error("Unsupported image response.");
      savedId = await db.$transaction(async (tx) => {
        const photo = await tx.galleryImage.create({ data: { ...details, media: { create: {
          ...metadata, url: url.href, publicId: asset.public_id, width: asset.width, height: asset.height,
        } } } });
        await tx.activityLog.create({ data: { actorId: actor.id, entity: "GalleryImage", entityId: photo.id, action: "Uploaded gallery image" } });
        return photo.id;
      });
    } catch {
      if (uploaded?.public_id) await client.uploader.destroy(uploaded.public_id).catch(() => undefined);
      redirect(`${path}?result=upload-failed`);
    }
  } else {
    await db.$transaction([
      db.galleryImage.update({ where: { id }, data: { ...details, media: { update: metadata } } }),
      db.activityLog.create({ data: { actorId: actor.id, entity: "GalleryImage", entityId: id, action: "Updated gallery image" } }),
    ]);
  }
  updateTag(publicContentTag);
  revalidatePath("/", "layout");
  redirect(`${root}/${savedId}?result=saved`);
}

export async function removeGalleryEntry(id: string) {
  const actor = await requireStaff(true);
  if (!identifier.safeParse(id).success) throw new Error("Invalid gallery entry.");
  const db = database();
  await db.$transaction([
    db.galleryImage.delete({ where: { id } }),
    db.activityLog.create({ data: { actorId: actor.id, entity: "GalleryImage", entityId: id, action: "Removed image from gallery" } }),
  ]);
  updateTag(publicContentTag);
  revalidatePath("/", "layout");
  redirect(root);
}
