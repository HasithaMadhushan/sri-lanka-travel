import Link from "next/link";
import { Lightbox } from "@/components/lightbox";
import { getGallery } from "@/lib/public-gallery";

export const metadata = {
  title: "Sri Lanka Travel Gallery",
  description: "Browse photographs of Sri Lanka’s coast, hill country, wildlife and heritage.",
  alternates: { canonical: "/gallery" },
};

export default async function GalleryPage({ searchParams }: { searchParams: Promise<{ category?: string | string[] }> }) {
  const query = await searchParams;
  const category = typeof query.category === "string" ? query.category : "";
  const photos = await getGallery();
  const categories = [...new Set(photos.map((entry) => entry.category))];
  const images = photos.filter((entry) => !category || entry.category === category).map(({ media }) => media);
  return <main>
    <section className="page-intro"><div className="shell"><p className="eyebrow">The island in pictures</p><h1>Travel gallery</h1></div></section>
    <section className="shell section-space">
      {!!categories.length && <nav className="filter-bar" aria-label="Photo categories">
        <Link href="/gallery" aria-current={!category ? "page" : undefined}>All photos</Link>
        {categories.map((entry) => <Link key={entry} href={`/gallery?category=${encodeURIComponent(entry)}`} aria-current={entry === category ? "page" : undefined}>{entry}</Link>)}
      </nav>}
      {images.length ? <Lightbox images={images} /> : <p>No published photos in this selection. <Link className="text-link" href="/destinations">Explore destinations</Link></p>}
    </section>
  </main>;
}
