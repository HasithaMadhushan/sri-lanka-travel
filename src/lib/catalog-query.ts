import { database } from "@/lib/db";

function publicContent(preview: boolean) {
  return {
    published: true,
    archivedAt: null,
    ...(preview ? {} : { sample: false }),
  } as const;
}

export async function queryCatalog(preview: boolean) {
  const db = database();
  const visible = publicContent(preview);
  const [destinations, tours, experiences] = await Promise.all([
    db.destination.findMany({
      where: visible, include: { cover: true, images: { orderBy: { position: "asc" }, include: { media: true } } },
      orderBy: { title: "asc" },
    }),
    db.tour.findMany({
      where: visible,
      include: {
        cover: true,
        destinations: { where: { destination: visible }, orderBy: { position: "asc" }, include: { destination: true } },
        images: { orderBy: { position: "asc" }, include: { media: true } },
        itinerary: { orderBy: { day: "asc" } },
      },
      orderBy: { duration: "asc" },
    }),
    db.experience.findMany({
      where: visible, include: { cover: true, destinations: { where: visible }, tours: { where: visible } },
      orderBy: { title: "asc" },
    }),
  ]);
  return {
    destinations: destinations.map((entry) => ({ ...entry, updatedAt: entry.updatedAt.toISOString() })),
    tours: tours.map((entry) => ({ ...entry, price: entry.price?.toString() ?? null, updatedAt: entry.updatedAt.toISOString() })),
    experiences: experiences.map((entry) => ({ ...entry, updatedAt: entry.updatedAt.toISOString() })),
  };
}

export async function queryIndexableCatalog() {
  const db = database();
  const where = publicContent(false);
  const select = { slug: true, updatedAt: true, seo: true } as const;
  const orderBy = { slug: "asc" } as const;
  const [destinations, tours, experiences] = await Promise.all([
    db.destination.findMany({ where, select, orderBy }),
    db.tour.findMany({ where, select, orderBy }),
    db.experience.findMany({ where, select, orderBy }),
  ]);
  return { destinations, tours, experiences };
}
