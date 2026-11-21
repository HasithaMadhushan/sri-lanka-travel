import type { MetadataRoute } from "next";
import { getCatalog } from "@/lib/catalog";
import { getSite } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL;
  if (!base || process.env.PREVIEW_CONTENT === "true" || process.env.VERCEL_ENV === "preview") return [];
  const [site, catalog] = await Promise.all([getSite(), getCatalog()]);
  const paths = ["/", "/about", "/contact", "/gallery", "/destinations", "/tours", "/experiences"];
  if (site.privacy) paths.push("/privacy");
  if (site.terms) paths.push("/terms");
  return [
    ...paths.map((path) => ({ url: new URL(path, base).href })),
    ...Object.entries(catalog).flatMap(([collection, entries]) => entries.filter(({ sample }) => !sample)
      .map(({ slug, updatedAt }) => ({ url: new URL(`/${collection}/${slug}`, base).href, lastModified: updatedAt }))),
  ];
}
