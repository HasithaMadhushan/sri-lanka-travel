import { publicIndexingEnabled } from "@/lib/preview";
import type { MetadataRoute } from "next";
import { queryIndexableCatalog } from "@/lib/catalog-query";
import { catalogSeoSchema } from "@/lib/catalog-seo";
import { getGuides } from "@/lib/guides";
import { guidePath, isGuideTranslationLanguage } from "@/lib/guide-languages";
import { cachePublicContent } from "@/lib/public-cache";
import { getSiteSeo } from "@/lib/site-seo";
import { getSite } from "@/lib/site";

const readIndexableCatalog = cachePublicContent("travel-indexable-catalog-v1", queryIndexableCatalog);

function isSelfCanonical(url: string, canonical?: string) {
  return !canonical || URL.parse(canonical)?.href === url;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL;
  if (!base || !publicIndexingEnabled()) return [];
  const [site, catalog, seo, guides] = await Promise.all([getSite(), readIndexableCatalog(), getSiteSeo(), getGuides()]);
  const paths = ["/about", "/contact", "/gallery", "/destinations", "/tours", "/experiences"];
  if (site.privacy) paths.push("/privacy");
  if (site.terms) paths.push("/terms");
  if (guides.length) paths.push("/guides");
  const homepage = new URL("/", base).href;
  return [
    ...(isSelfCanonical(homepage, seo.canonical) ? [{ url: homepage }] : []),
    ...paths.map((path) => ({ url: new URL(path, base).href })),
    ...guides.flatMap(({ slug, updatedAt, translations }) => [
      { url: new URL(guidePath(slug), base).href, lastModified: updatedAt },
      ...translations.flatMap(({ language, updatedAt }) => isGuideTranslationLanguage(language)
        ? [{ url: new URL(guidePath(slug, language), base).href, lastModified: updatedAt }]
        : []),
    ]),
    ...Object.entries(catalog).flatMap(([collection, entries]) => entries.flatMap(({ slug, updatedAt, seo }) => {
      const url = new URL(`/${collection}/${slug}`, base).href;
      const canonical = catalogSeoSchema.safeParse(seo).data?.canonical;
      return isSelfCanonical(url, canonical) ? [{ url, lastModified: updatedAt }] : [];
    })),
  ];
}
