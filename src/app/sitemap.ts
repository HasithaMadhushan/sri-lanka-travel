import { demoEnabled } from "@/lib/preview";
import type { MetadataRoute } from "next";
import { getCatalog } from "@/lib/catalog";
import { getGuides } from "@/lib/guides";
import { getSiteSeo } from "@/lib/site-seo";
import { getSite } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL;
  if (!base || (demoEnabled() || process.env.PREVIEW_CONTENT === "true") || process.env.VERCEL_ENV === "preview") return [];
  const [site, catalog, seo, guides] = await Promise.all([getSite(), getCatalog(), getSiteSeo(), getGuides()]);
  const paths = ["/about", "/contact", "/gallery", "/destinations", "/tours", "/experiences"];
  if (site.privacy) paths.push("/privacy");
  if (site.terms) paths.push("/terms");
  if (guides.length) paths.push("/guides");
  const homepage = seo.canonical || new URL("/", base).href;
  return [
    ...(new URL(homepage).origin === new URL(base).origin ? [{ url: homepage }] : []),
    ...paths.map((path) => ({ url: new URL(path, base).href })),
    ...guides.map(({ slug, updatedAt }) => ({ url: new URL(`/guides/${slug}`, base).href, lastModified: updatedAt })),
    ...Object.entries(catalog).flatMap(([collection, entries]) => entries.filter(({ sample }) => !sample)
      .map(({ slug, updatedAt }) => ({ url: new URL(`/${collection}/${slug}`, base).href, lastModified: updatedAt }))),
  ];
}
