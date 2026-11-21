import { demoEnabled } from "@/lib/preview";
import type { Metadata } from "next";
import "@fontsource-variable/playfair-display";
import "@fontsource-variable/inter";
import "./globals.css";

const base = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");
export const metadata: Metadata = {
  metadataBase: new URL(base),
  title: { default: "Serendib Trails | Sri Lanka Journeys", template: "%s | Serendib Trails" },
  description: "Explore Sri Lanka's coast, tea country, wildlife and ancient cities. Start planning a journey around your interests.",
  robots: (demoEnabled() || process.env.PREVIEW_CONTENT === "true") ? { index: false, follow: false } : undefined,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return <html lang="en"><body>{children}</body></html>;
}
