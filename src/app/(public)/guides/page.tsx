import type { Metadata } from "next";
import Link from "next/link";
import { TravelImage } from "@/components/travel-media";
import { getGuides } from "@/lib/guides";

export async function generateMetadata(): Promise<Metadata> {
  const guides = await getGuides();
  return {
    title: "Sri Lanka Travel Guides",
    description: "Travel guides for planning a journey through Sri Lanka.",
    alternates: { canonical: "/guides" },
    robots: guides.length ? undefined : { index: false, follow: false },
  };
}

export default async function GuidesPage() {
  const guides = await getGuides();
  return <main>
    <section className="page-intro"><div className="shell">
      <h1>Sri Lanka travel guides</h1>
    </div></section>
    <section className="shell section-space" aria-label="Travel guides">
      {guides.length ? <div className="catalog-grid">{guides.map((guide) => (
        <article className="catalog-card" key={guide.slug}>
          {guide.cover && <div className="catalog-card-image">
            <TravelImage media={guide.cover} sizes="(max-width: 650px) 100vw, (max-width: 1000px) 50vw, 33vw" />
          </div>}
          <div className="catalog-card-body">
            <h2 className="text-[1.65rem]"><Link href={`/guides/${guide.slug}`} className="hover:underline">{guide.title}</Link></h2>
            <p>{guide.summary}</p>
          </div>
        </article>
      ))}</div> : <p>No guides have been published yet. <Link className="text-link" href="/destinations">Explore destinations</Link></p>}
    </section>
  </main>;
}
