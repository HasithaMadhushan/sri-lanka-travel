import { demoEnabled, publicIndexingEnabled, stagingEnabled } from "@/lib/preview";
import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  if (stagingEnabled() && !demoEnabled()) {
    // Crawlers must be able to read the X-Robots-Tag emitted on staging.
    return { rules: { userAgent: "*", disallow: ["/admin", "/api"] } };
  }
  if (!publicIndexingEnabled()) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  const base = process.env.NEXT_PUBLIC_SITE_URL;
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api"] }, sitemap: base ? new URL("/sitemap.xml", base).href : undefined };
}
