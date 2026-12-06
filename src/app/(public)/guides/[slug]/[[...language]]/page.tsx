import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StructuredData } from "@/components/structured-data";
import { TravelImage } from "@/components/travel-media";
import { getGuide } from "@/lib/guides";
import { guideLanguageNames, guidePath, isGuideTranslationLanguage, type GuideLanguage } from "@/lib/guide-languages";

type Props = { params: Promise<{ slug: string; language?: string[] }> };
const copy = {
  en: { by: "By", explore: "Explore", plan: "Plan your trip", dateLocale: "en-GB" },
  de: { by: "Von", explore: "Entdecken Sie", plan: "Reise planen", dateLocale: "de" },
  fr: { by: "Par", explore: "Découvrir", plan: "Planifier votre voyage", dateLocale: "fr" },
} satisfies Record<GuideLanguage, Record<string, string>>;

async function resolveGuide(params: Props["params"]) {
  const { slug, language: segments } = await params;
  const requested = segments?.[0];
  if (segments && (segments.length !== 1 || !requested || !isGuideTranslationLanguage(requested))) notFound();
  const language: GuideLanguage = requested && isGuideTranslationLanguage(requested) ? requested : "en";
  const guide = await getGuide(slug);
  if (!guide?.publishedAt) notFound();
  const content = language === "en" ? guide : guide.translations.find((entry) => entry.language === language);
  if (!content?.publishedAt) notFound();
  const alternateLanguages: GuideLanguage[] = ["en", ...guide.translations.map(({ language }) => language).filter(isGuideTranslationLanguage)];
  return { guide, content, published: new Date(content.publishedAt), language, alternateLanguages };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { guide, content, published, language, alternateLanguages } = await resolveGuide(params);
  const canonical = guidePath(guide.slug, language);
  const languages = Object.fromEntries(alternateLanguages.map((code) => [code, guidePath(guide.slug, code)]));
  return {
    title: content.title,
    description: content.summary,
    alternates: { canonical, languages: alternateLanguages.length > 1 ? { ...languages, "x-default": guidePath(guide.slug) } : undefined },
    openGraph: {
      type: "article", url: canonical, title: content.title, description: content.summary,
      publishedTime: published.toISOString(),
      modifiedTime: new Date(content.updatedAt).toISOString(),
      images: guide.cover ? [{ url: guide.cover.url, alt: guide.cover.alt }] : [],
    },
  };
}

export default async function GuidePage({ params }: Props) {
  const { guide, content, published, language, alternateLanguages } = await resolveGuide(params);
  const base = process.env.NEXT_PUBLIC_SITE_URL;
  const labels = copy[language];
  const dateLabel = new Intl.DateTimeFormat(labels.dateLocale, { dateStyle: "long", timeZone: "Asia/Colombo" });
  const destination = guide.destination;
  const showDestination = destination?.published && !destination.archivedAt && !destination.sample;
  const inquiryParams = new URLSearchParams();
  if (language !== "en") inquiryParams.set("lang", language);
  if (showDestination) inquiryParams.set("destination", destination.slug);
  const inquiryHref = inquiryParams.size ? `/contact?${inquiryParams}` : "/contact";
  return <main>
    {base && <StructuredData value={{
      "@context": "https://schema.org",
      "@type": "Article",
      headline: content.title,
      description: content.summary,
      inLanguage: language,
      mainEntityOfPage: new URL(guidePath(guide.slug, language), base).href,
      datePublished: published.toISOString(),
      dateModified: new Date(content.updatedAt).toISOString(),
      author: { "@type": "Person", name: guide.author },
      ...(guide.cover ? { image: new URL(guide.cover.url, base).href } : {}),
    }} />}
    <article lang={language}>
      <header className="page-intro"><div className="shell">
        <nav aria-label="Breadcrumb" className="breadcrumb" lang="en">
          <Link href="/">Home</Link><span aria-hidden="true">/</span>
          <Link href="/guides">Travel guides</Link><span aria-hidden="true">/</span>
          <span aria-current="page" lang={language}>{content.title}</span>
        </nav>
        <h1>{content.title}</h1>
        <p>{content.summary}</p>
        <p className="text-sm">{labels.by} {guide.author} · <time dateTime={published.toISOString()}>{dateLabel.format(published)}</time></p>
        {alternateLanguages.length > 1 && <nav aria-label="Guide languages" lang="en" className="flex flex-wrap gap-4">
          {alternateLanguages.map((code) => <Link key={code} href={guidePath(guide.slug, code)} hrefLang={code} lang={code} aria-current={language === code ? "page" : undefined}>{guideLanguageNames[code]}</Link>)}
        </nav>}
      </div></header>
      <div className="shell section-space">
        {guide.cover && <div className="mb-10">
          <TravelImage media={guide.cover} sizes="(max-width: 650px) 100vw, 1220px" priority className="aspect-video w-full object-cover" />
        </div>}
        <div className="mx-auto max-w-3xl space-y-5 [overflow-wrap:anywhere]">
          {content.body.split(/\r?\n(?:[ \t]*\r?\n)+/).map((block, index) => (
            block.startsWith("## ") && !block.includes("\n") && block.slice(3).trim()
              ? <h2 className="pt-4 text-3xl" key={index}>{block.slice(3).trim()}</h2>
              : <p className="whitespace-pre-line" key={index}>{block}</p>
          ))}
          <div className="flex flex-wrap gap-4 border-t border-[var(--line)] pt-6">
            {showDestination && <Link className="text-link" href={`/destinations/${destination.slug}`}>{labels.explore} {destination.title}</Link>}
            <Link className="button-solid" href={inquiryHref}>{labels.plan}</Link>
          </div>
        </div>
      </div>
    </article>
  </main>;
}
