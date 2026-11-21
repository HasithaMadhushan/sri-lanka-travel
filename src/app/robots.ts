import { demoEnabled } from "@/lib/preview";
import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  if ((demoEnabled() || process.env.PREVIEW_CONTENT === "true") || process.env.VERCEL_ENV === "preview") {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  const base = process.env.NEXT_PUBLIC_SITE_URL;
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api"] }, sitemap: base ? new URL("/sitemap.xml", base).href : undefined };
}
