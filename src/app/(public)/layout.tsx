import { demoEnabled, previewEnabled } from "@/lib/preview";
import type { Metadata } from "next";
import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { TravelHeader } from "@/components/travel-header";
import { hasGuides } from "@/lib/guides";
import { getSite } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const { brand } = await getSite();
  return { title: { default: `${brand} | Sri Lanka Journeys`, template: `%s | ${brand}` } };
}

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const [site, showGuides] = await Promise.all([getSite(), hasGuides()]);
  const number = (site.whatsapp || process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "").replace(/^\+/, "");
  return (
    <>
      <a href="#content" className="skip-link">Skip to content</a>
      {demoEnabled() && <p className="bg-[#173D32] px-4 py-2 text-center text-sm text-white">Portfolio demo · Sample itineraries · Inquiries disabled</p>}
      <TravelHeader brand={site.brand} brandMark={site.brandMark} />
      <div id="content" tabIndex={-1}>{children}</div>
      <footer className="travel-footer">
        <div className="shell footer-grid">
          <div><Link href="/" className="brand"><BrandMark media={site.brandMark} /><span>{site.brand}</span></Link><p>{site.footer}</p></div>
          <div><h2>Explore</h2><Link href="/destinations">Destinations</Link><Link href="/tours">Tour packages</Link><Link href="/experiences">Experiences</Link><Link href="/gallery">Gallery</Link>{showGuides && <Link href="/guides">Travel guides</Link>}</div>
          <div><h2>Plan a trip</h2><Link href="/about">About us</Link><Link href="/contact">Contact us</Link>
            {site.email && <a href={`mailto:${site.email}`}>{site.email}</a>}
            {site.phone && <a href={`tel:${site.phone.replace(/[^+\d]/g, "")}`}>{site.phone}</a>}
            {site.social.map(({ label, url }) => <a key={url} href={url}>{label}</a>)}
          </div>
        </div>
        <div className="shell footer-bottom"><span>© {new Date().getFullYear()} {site.brand}</span><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link>{previewEnabled() && <Link href="/photo-credits">Photo credits</Link>}</div>
      </footer>
      {!demoEnabled() && /^[1-9]\d{7,14}$/.test(number) && (
        <a className="chat-link" aria-label="Contact us on WhatsApp" href={`https://wa.me/${number}?text=${encodeURIComponent("Hello, I’d like help planning a trip to Sri Lanka.")}`}>
          <MessageCircle aria-hidden />
        </a>
      )}
    </>
  );
}
