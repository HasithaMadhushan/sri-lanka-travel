import Link from "next/link";
import { getSite } from "@/lib/site";
import { TravelImage } from "@/components/travel-media";

export const metadata = {
  title: "About Our Sri Lanka Travel Planning",
  description: "Learn how to shape a Sri Lanka itinerary around your interests and travel dates.",
  alternates: { canonical: "/about" },
};

export default async function AboutPage() {
  const site = await getSite();
  return <main>
    <section className="page-intro"><div className="shell"><p className="eyebrow">About {site.brand}</p><h1>A journey shaped around you.</h1></div></section>
    <section className="shell section-space home-intro">
      <div><h2>See the island your way.</h2><p>{site.about}</p><Link href="/contact" className="button-solid">Plan your journey</Link></div>
      {site.heroImage && <TravelImage media={site.heroImage} sizes="(max-width: 650px) 100vw, 50vw" />}
    </section>
  </main>;
}
