import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StructuredData } from "@/components/structured-data";
import { TravelImage } from "@/components/travel-media";
import { getGuide } from "@/lib/guides";

type Props = { params: Promise<{ slug: string }> };
const dateLabel = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "Asia/Colombo" });

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const guide = await getGuide((await params).slug);
  if (!guide) notFound();
  const canonical = `/guides/${guide.slug}`;
  return {
    title: guide.title,
    description: guide.summary,
    alternates: { canonical },
    openGraph: {
      type: "article", url: canonical, title: guide.title, description: guide.summary,
      publishedTime: guide.publishedAt ? new Date(guide.publishedAt).toISOString() : undefined,
      modifiedTime: new Date(guide.updatedAt).toISOString(),
      images: guide.cover ? [{ url: guide.cover.url, alt: guide.cover.alt }] : [],
    },
  };
}

export default async function GuidePage({ params }: Props) {
  const guide = await getGuide((await params).slug);
  if (!guide?.publishedAt) notFound();
  const base = process.env.NEXT_PUBLIC_SITE_URL;
  const published = new Date(guide.publishedAt);
  const destination = guide.destination;
  const showDestination = destination?.published && !destination.archivedAt && !destination.sample;
  return <main>
    {base && <StructuredData value={{
      "@context": "https://schema.org",
      "@type": "Article",
      headline: guide.title,
      description: guide.summary,
      mainEntityOfPage: new URL(`/guides/${guide.slug}`, base).href,
      datePublished: published.toISOString(),
      dateModified: new Date(guide.updatedAt).toISOString(),
      author: { "@type": "Person", name: guide.author },
      ...(guide.cover ? { image: new URL(guide.cover.url, base).href } : {}),
    }} />}
    <article>
      <header className="page-intro"><div className="shell">
        <nav aria-label="Breadcrumb" className="breadcrumb">
          <Link href="/">Home</Link><span aria-hidden="true">/</span>
          <Link href="/guides">Travel guides</Link><span aria-hidden="true">/</span>
          <span aria-current="page">{guide.title}</span>
        </nav>
        <h1>{guide.title}</h1>
        <p>{guide.summary}</p>
        <p className="text-sm">By {guide.author} · <time dateTime={published.toISOString()}>{dateLabel.format(published)}</time></p>
      </div></header>
      <div className="shell section-space">
        {guide.cover && <div className="mb-10">
          <TravelImage media={guide.cover} sizes="(max-width: 650px) 100vw, 1220px" priority className="aspect-video w-full object-cover" />
        </div>}
        <div className="mx-auto max-w-3xl space-y-5 [overflow-wrap:anywhere]">
          {guide.body.split(/\r?\n(?:[ \t]*\r?\n)+/).map((block, index) => (
            block.startsWith("## ") && !block.includes("\n") && block.slice(3).trim()
              ? <h2 className="pt-4 text-3xl" key={index}>{block.slice(3).trim()}</h2>
              : <p className="whitespace-pre-line" key={index}>{block}</p>
          ))}
          <div className="flex flex-wrap gap-4 border-t border-[var(--line)] pt-6">
            {showDestination && <Link className="text-link" href={`/destinations/${destination.slug}`}>Explore {destination.title}</Link>}
            <Link className="button-solid" href={showDestination ? `/contact?destination=${destination.slug}` : "/contact"}>Plan your trip</Link>
          </div>
        </div>
      </div>
    </article>
  </main>;
}
