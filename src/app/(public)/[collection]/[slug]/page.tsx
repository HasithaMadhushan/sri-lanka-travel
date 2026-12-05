import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { CatalogCard } from "@/components/catalog-card";
import { StructuredData } from "@/components/structured-data";
import { Lightbox } from "@/components/lightbox";
import { RouteMap, type MapStop } from "@/components/route-map";
import { TravelImage } from "@/components/travel-media";
import { collections, getCatalog, isCollection } from "@/lib/catalog";
import { sampleMapCoordinates } from "@/lib/sample-map-coordinates";

type Props = { params: Promise<{ collection: string; slug: string }> };

async function getEntry(params: Props["params"]) {
  const { collection, slug } = await params;
  if (!isCollection(collection)) notFound();
  const catalog = await getCatalog();
  const entry = catalog[collection].find((item) => item.slug === slug);
  if (!entry) notFound();
  return { collection, entry, catalog };
}

const seoSchema = z.object({
  title: z.string().optional(),
  description: z.string().optional(),
  canonical: z.url().optional(),
  image: z.string().optional(),
  socialTitle: z.string().optional(),
  socialDescription: z.string().optional(),
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { collection, entry } = await getEntry(params);
  const seo = seoSchema.safeParse(entry.seo).data;
  const title = seo?.title || `${entry.title} | Sri Lanka ${collections[collection].singular}`;
  const description = seo?.description || entry.summary;
  const image = seo?.image || entry.cover?.url;
  return {
    title, description,
    alternates: { canonical: seo?.canonical || `/${collection}/${entry.slug}` },
    openGraph: { title: seo?.socialTitle || title, description: seo?.socialDescription || description, images: image ? [image] : [] },
    twitter: { card: image ? "summary_large_image" : "summary", title: seo?.socialTitle || title, description: seo?.socialDescription || description, images: image ? [image] : [] },
    robots: entry.sample ? { index: false, follow: false } : undefined,
  };
}

function List({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return <section><h2>{title}</h2><ul>{items.map((item) => <li key={item}>{item}</li>)}</ul></section>;
}

function mapStop(place: {
  title: string;
  slug: string;
  latitude?: number | null;
  longitude?: number | null;
  sample: boolean;
}, index: number): MapStop[] {
  const coordinates: MapStop["coordinates"] | undefined =
    typeof place.longitude === "number" && typeof place.latitude === "number"
      ? [place.longitude, place.latitude]
      : place.sample && Object.hasOwn(sampleMapCoordinates, place.slug) ? sampleMapCoordinates[place.slug] : undefined;
  return coordinates ? [{ title: place.title, position: index + 1, coordinates }] : [];
}

export default async function DetailPage({ params }: Props) {
  const { collection, entry, catalog } = await getEntry(params);
  const context = `${collections[collection].singular}=${entry.slug}`;
  const inquiry = `/contact?${context}${"location" in entry ? "&place=" + encodeURIComponent(entry.title) : ""}`;
  const inquiryLabel = collection === "tours" ? "Inquire about this tour" : "Plan your trip";
  const packages = "location" in entry
    ? catalog.tours.filter((tour) => tour.destinations.some(({ destinationId }) => destinationId === entry.id))
    : "duration" in entry
      ? catalog.tours.filter((tour) => tour.id !== entry.id && (tour.category === entry.category || tour.destinations.some(({ destinationId }) => entry.destinations.some((related) => related.destinationId === destinationId))))
      : catalog.tours.filter((tour) => entry.tours.some(({ id }) => id === tour.id));
  const base = process.env.NEXT_PUBLIC_SITE_URL;
  const path = `/${collection}/${entry.slug}`;
  const route = "duration" in entry ? entry.destinations.map(({ destination }) => destination) : [];
  const mappedPlaces = "location" in entry ? [entry] : route;
  const stops = mappedPlaces.flatMap(mapStop);
  const mapStyle = process.env.MAP_STYLE_URL?.trim() || "https://tiles.openfreemap.org/styles/liberty";
  return (
    <main>
      {base && !entry.sample && <StructuredData value={{
        "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: base },
          { "@type": "ListItem", position: 2, name: collections[collection].title, item: new URL(`/${collection}`, base).href },
          { "@type": "ListItem", position: 3, name: entry.title, item: new URL(path, base).href },
        ],
      }} />}
      {base && !entry.sample && collection === "destinations" && <StructuredData value={{
        "@context": "https://schema.org", "@type": "TouristDestination", name: entry.title, description: entry.summary,
        url: new URL(path, base).href, ...(entry.cover ? { image: new URL(entry.cover.url, base).href } : {}),
      }} />}
      <section className={entry.cover ? "detail-hero with-image" : "detail-hero page-intro"}>
        {entry.cover && <TravelImage media={entry.cover} sizes="100vw" priority />}
        <div className="shell detail-title">
          <nav aria-label="Breadcrumb" className="breadcrumb"><Link href="/">Home</Link><span>/</span><Link href={`/${collection}`}>{collections[collection].title}</Link><span>/</span><span aria-current="page">{entry.title}</span></nav>
          <p className="eyebrow">{entry.sample ? "Sample · " : ""}{"location" in entry ? entry.location : "duration" in entry ? `${entry.duration} days · ${entry.category}` : "Sri Lanka experience"}</p>
          <h1>{entry.title}</h1>
          <p>{entry.summary}</p>
          <div className="mt-6 hidden max-[650px]:block">
            <Link className={entry.cover ? "button-gold" : "button-solid"} href={inquiry}>{inquiryLabel}</Link>
          </div>
        </div>
      </section>
      <div className="shell section-space detail-layout">
        <div className="detail-copy">
          <section><h2>{"duration" in entry ? "Tour overview" : `About ${entry.title}`}</h2><p>{entry.description}</p></section>
          {"location" in entry && <>
            <List title="Things to do" items={entry.thingsToDo} />
            <List title="Popular attractions" items={entry.attractions} />
            {entry.bestTime && <section><h2>When to visit</h2><p>{entry.bestTime}</p>{entry.seasonSource?.startsWith("https://") && <a href={entry.seasonSource}>Seasonal guidance source</a>}</section>}
            <List title="Travel tips" items={entry.tips} />
            {!!stops.length && <section><h2>Location</h2>
              <RouteMap stops={stops} total={1} style={mapStyle} sample={entry.sample} />
            </section>}
          </>}
          {"duration" in entry && <>
            {!!route.length && <section><h2>Along the route</h2>
              <ol className="mt-3 list-decimal pl-6">{route.map((destination) => (
                <li key={destination.id}><Link href={`/destinations/${destination.slug}`}>{destination.title}</Link></li>
              ))}</ol>
              {!!stops.length && <RouteMap stops={stops} total={route.length} style={mapStyle} sample={route.some(({ sample }) => sample)} />}
            </section>}
            {!!entry.itinerary.length && <section><h2>Day-by-day itinerary</h2>{entry.itinerary.map((day) => (
              <details key={day.day}><summary>Day {day.day} · {day.title}</summary><p>{day.description}</p></details>
            ))}</section>}
            <List title="Included" items={entry.included} /><List title="Excluded" items={entry.excluded} />
            {entry.accommodation && <section><h2>Accommodation</h2><p>{entry.accommodation}</p></section>}
          </>}
          {"highlights" in entry && <>
            <List title="Experience highlights" items={entry.highlights} />
            {!!entry.destinations.length && <section><h2>Where to go</h2><ul>{entry.destinations.map((place) => <li key={place.id}><Link href={`/destinations/${place.slug}`}>{place.title}</Link></li>)}</ul></section>}
          </>}
          {"images" in entry && !!entry.images.length && <section><h2>Photos</h2><Lightbox images={entry.images.map(({ media }) => media)} /></section>}
        </div>
        <aside className="inquire-aside">
          <h2>Plan this journey</h2>
          {"price" in entry && entry.price && entry.currency && !entry.sample && <p>From {entry.currency} {entry.price.toString()}</p>}
          <p>Share your dates and travel preferences with our team.</p>
          <Link className="button-solid" href={inquiry}>{inquiryLabel}</Link>
        </aside>
      </div>
      {!!packages.length && <section className="shell section-space related-tours"><h2>Related tours</h2><div className="catalog-grid">{packages.slice(0, 3).map((tour) => <CatalogCard item={tour} key={tour.slug} collection="tours" />)}</div></section>}
    </main>
  );
}
