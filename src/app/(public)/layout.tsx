import Link from "next/link";
import { Compass, MessageCircle } from "lucide-react";
import { TravelHeader } from "@/components/travel-header";
import { getSite } from "@/lib/site";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const site = await getSite();
  const number = (site.whatsapp || process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "").replace(/^\+/, "");
  return (
    <>
      <a href="#content" className="skip-link">Skip to content</a>
      <TravelHeader brand={site.brand} />
      <div id="content" tabIndex={-1}>{children}</div>
      <footer className="travel-footer">
        <div className="shell footer-grid">
          <div><Link href="/" className="brand"><Compass aria-hidden /> {site.brand}</Link><p>{site.footer}</p></div>
          <div><h2>Explore</h2><Link href="/destinations">Destinations</Link><Link href="/tours">Tour packages</Link><Link href="/experiences">Experiences</Link><Link href="/gallery">Gallery</Link></div>
          <div><h2>Plan a trip</h2><Link href="/about">About us</Link><Link href="/contact">Contact us</Link>
            {site.email && <a href={`mailto:${site.email}`}>{site.email}</a>}
            {site.phone && <a href={`tel:${site.phone.replace(/[^+\d]/g, "")}`}>{site.phone}</a>}
            {site.social.map(({ label, url }) => <a key={url} href={url}>{label}</a>)}
          </div>
        </div>
        <div className="shell footer-bottom"><span>© {new Date().getFullYear()} {site.brand}</span><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link>{process.env.PREVIEW_CONTENT === "true" && process.env.VERCEL_ENV !== "production" && <Link href="/photo-credits">Photo credits</Link>}</div>
      </footer>
      {/^[1-9]\d{7,14}$/.test(number) && (
        <a className="chat-link" aria-label="Contact us on WhatsApp" href={`https://wa.me/${number}?text=${encodeURIComponent("Hello, I’d like help planning a trip to Sri Lanka.")}`}>
          <MessageCircle aria-hidden />
        </a>
      )}
    </>
  );
}
