"use server";

import { revalidatePath, updateTag } from "next/cache";
import { publicContentTag } from "@/lib/public-cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { database } from "@/lib/db";
import { Prisma } from "@/generated/prisma/client";
import { isKind } from "./kinds";

const id = z.string().regex(/^[a-z0-9-]{1,80}$/);
const slug = z.string().min(2).max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const https = z.url({ protocol: /^https$/ });
const text = (length: number) => z.string().trim().min(1).max(length);
const coordinate = (limit: number) => z.string().regex(/^-?(?:\d+(?:\.\d+)?|\.\d+)$/)
  .transform(Number).pipe(z.number().min(-limit).max(limit)).nullable();

export async function saveCatalogEntry(kind: string, entryId: string, form: FormData) {
  const actor = await requireStaff(true);
  if (!isKind(kind) || !id.safeParse(entryId).success) throw new Error("Invalid catalog entry.");
  const list = `/admin/catalog/${kind}`;
  const editor = `${list}/${entryId}`;
  const read = (field: string) => String(form.get(field) ?? "").trim();
  const lines = (field: string) => read(field).split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const refs = (field: string) => [...new Set(form.getAll(field).map(String))];
  const command = read("command");

  const common = z.object({
    slug, title: text(140), summary: text(350), description: text(12000),
    coverId: id.nullable(), published: z.boolean(), sample: z.boolean(),
    seo: z.object({
      title: z.string().max(120), description: z.string().max(350),
      canonical: z.union([https, z.literal("")]), image: z.union([https, z.literal("")]),
      socialTitle: z.string().max(120), socialDescription: z.string().max(350),
    }),
  }).safeParse({
    slug: read("slug"), title: read("title"), summary: read("summary"), description: read("description"),
    coverId: read("coverId") || null, published: form.has("published"), sample: form.has("sample"),
    seo: Object.fromEntries(["title", "description", "canonical", "image", "socialTitle", "socialDescription"].map((key) => [key, read(`seo-${key}`)])),
  });

  const gallery = z.array(id).max(40).safeParse(refs("images"));
  const row = z.array(text(1500)).max(60);
  const destination = z.object({
    category: text(80), location: text(120), bestTime: z.string().max(1800),
    latitude: coordinate(90), longitude: coordinate(180),
    seasonSource: z.union([https, z.literal("")]), thingsToDo: row, attractions: row, tips: row,
  }).refine(({ latitude, longitude }) => (latitude === null) === (longitude === null))
  .safeParse({ category: read("category"), location: read("location"), bestTime: read("bestTime"), seasonSource: read("seasonSource"),
    latitude: read("latitude") || null, longitude: read("longitude") || null,
    thingsToDo: lines("thingsToDo"), attractions: lines("attractions"), tips: lines("tips") });

  const dayLines = lines("itinerary").map((line, index) => {
    const delimiter = line.indexOf("|");
    return { day: index + 1, title: delimiter < 0 ? line : line.slice(0, delimiter).trim(), description: delimiter < 0 ? "" : line.slice(delimiter + 1).trim() };
  });
  const tour = z.object({
    category: text(80), duration: z.coerce.number().int().min(1).max(90), included: row, excluded: row,
    accommodation: z.string().max(2400), price: z.union([z.literal(""), z.string().regex(/^\d{1,10}(?:\.\d{1,2})?$/).refine((value) => Number(value) > 0)]),
    currency: z.union([z.literal(""), z.string().regex(/^[A-Z]{3}$/)]),
    itinerary: z.array(z.object({ day: z.number(), title: text(200), description: text(2400) })).max(90),
    places: z.array(id).max(80),
  }).refine((data) => Boolean(data.price) === Boolean(data.currency) && (!data.itinerary.length || data.itinerary.length === data.duration))
    .safeParse({
      category: read("category"), duration: read("duration"), included: lines("included"), excluded: lines("excluded"),
      accommodation: read("accommodation"), price: read("price"), currency: read("currency").toUpperCase(), itinerary: dayLines, places: refs("places"),
    });
  const experience = z.object({ highlights: row, places: z.array(id).max(80), tours: z.array(id).max(80) })
    .safeParse({ highlights: lines("highlights"), places: refs("places"), tours: refs("tours") });
  const lifecycle = (command === "archive" || command === "restore") && entryId !== "new";
  if (!lifecycle && (!common.success || !gallery.success || !(kind === "destinations" ? destination.success : kind === "tours" ? tour.success : experience.success))) {
    redirect(`${editor}?result=invalid`);
  }

  const db = database();
  let savedId = entryId;
  try {
    savedId = await db.$transaction(async (tx) => {
      const where = { id: entryId };
      if (lifecycle) {
        const data = { archivedAt: command === "archive" ? new Date() : null, published: false };
        if (kind === "destinations") await tx.destination.update({ where, data });
        else if (kind === "tours") await tx.tour.update({ where, data });
        else await tx.experience.update({ where, data });
      } else {
        if (!common.success || !gallery.success) throw new Error("Invalid catalog entry.");
        const shared = { ...common.data, seo: Object.fromEntries(Object.entries(common.data.seo).filter(([, value]) => value !== "")) };
        const images = gallery.data.map((mediaId, position) => ({ mediaId, position }));
        if (kind === "destinations" && destination.success) {
          const { latitude, longitude, ...details } = destination.data;
          const coordinates = form.has("latitude") || form.has("longitude") ? { latitude, longitude } : {};
          const data = { ...shared, ...details, ...coordinates };
          savedId = entryId === "new"
            ? (await tx.destination.create({ data: { ...data, images: { create: images } } })).id
            : (await tx.destination.update({ where: { ...where, archivedAt: null }, data: { ...data, images: { deleteMany: {}, create: images } } })).id;
        } else if (kind === "tours" && tour.success) {
          const { itinerary, places, price, currency, ...properties } = tour.data;
          const data = { ...shared, ...properties, price: price ? new Prisma.Decimal(price) : null, currency: currency || null };
          const destinations = places.map((destinationId, position) => ({ destinationId, position }));
          savedId = entryId === "new"
            ? (await tx.tour.create({ data: { ...data, destinations: { create: destinations }, images: { create: images }, itinerary: { create: itinerary } } })).id
            : (await tx.tour.update({ where: { ...where, archivedAt: null }, data: { ...data, destinations: { deleteMany: {}, create: destinations }, images: { deleteMany: {}, create: images }, itinerary: { deleteMany: {}, create: itinerary } } })).id;
        } else if (kind === "experiences" && experience.success) {
          const { places, tours, highlights } = experience.data;
          const destinations = places.map((id) => ({ id }));
          const packages = tours.map((id) => ({ id }));
          const data = { ...shared, highlights };
          savedId = entryId === "new"
            ? (await tx.experience.create({ data: { ...data, destinations: { connect: destinations }, tours: { connect: packages } } })).id
            : (await tx.experience.update({ where: { ...where, archivedAt: null }, data: { ...data, destinations: { set: destinations }, tours: { set: packages } } })).id;
        }
      }
      await tx.activityLog.create({ data: { actorId: actor.id, entity: kind, entityId: savedId, action: lifecycle ? `${command === "archive" ? "Archived" : "Restored"} catalog entry` : "Saved catalog entry" } });
      return savedId;
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") redirect(`${editor}?result=duplicate`);
      if (["P2003", "P2025"].includes(error.code)) redirect(`${editor}?result=unavailable`);
    }
    throw error;
  }
  updateTag(publicContentTag);
  revalidatePath("/", "layout");
  revalidatePath("/sitemap.xml");
  redirect(`${list}/${savedId}?result=saved`);
}
