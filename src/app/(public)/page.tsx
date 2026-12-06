import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, Compass, Map, Route } from "lucide-react";
import { CatalogCard } from "@/components/catalog-card";
import { TravelImage } from "@/components/travel-media";
import { getCatalog } from "@/lib/catalog";
import { sriLankanDate } from "@/lib/inquiry-schema";
import { getSite } from "@/lib/site";
import { getSiteSeo } from "@/lib/site-seo";
import { getGallery, getTestimonials } from "@/lib/public-gallery";
import { Lightbox } from "@/components/lightbox";
import { TripPlanner } from "@/components/trip-planner";
import { StructuredData } from "@/components/structured-data";
import { previewEnabled } from "@/lib/preview";

export async function generateMetadata(): Promise<Metadata> {
  const [site, seo] = await Promise.all([getSite(), getSiteSeo()]);
  const title = seo.title || `${site.brand} | Sri Lanka Journeys`;
  const description = seo.description || site.heroCopy;
  const canonical = seo.canonical || "/";
  const image = seo.image || site.heroImage?.url;
  const social = {
    title: seo.socialTitle || title,
    description: seo.socialDescription || description,
    images: image ? [image] : undefined,
  };
  return {
    title: { absolute: title }, description, alternates: { canonical },
    openGraph: { ...social, url: canonical, type: "website", siteName: site.brand },
    twitter: { ...social, card: image ? "summary_large_image" : "summary" },
  };
}

export default async function Home() {
  const [site, { destinations, tours, experiences }, photos, reviews] = await Promise.all([getSite(), getCatalog(), getGallery(), getTestimonials()]);
  const base = process.env.NEXT_PUBLIC_SITE_URL;
  const introPhoto = destinations.find(({ slug }) => slug === "ella")?.cover;
  const closingPhoto = destinations.find(({ slug }) => slug === "mirissa")?.cover;
  return (
    <main>
      {base && !previewEnabled() && <StructuredData value={{
        "@context": "https://schema.org", "@type": "TravelAgency", name: site.brand, url: base,
        ...(site.email ? { email: site.email } : {}), ...(site.phone ? { telephone: site.phone } : {}),
      }} />}
      <section className="home-hero">
        {site.heroImage && <TravelImage media={site.heroImage} sizes="100vw" priority />}
        <div className="shell hero-copy">
          <p className="eyebrow">Sri Lanka · Tailor-made travel</p>
          <h1>{site.heroTitle}</h1>
          <p>{site.heroCopy}</p>
          <div className="hero-actions">
            <Link className="button-gold" href="#destinations">Explore Sri Lanka <ArrowDown aria-hidden size={17} /></Link>
            <Link className="button-outline" href="/contact">Plan your journey <ArrowUpRight aria-hidden size={17} /></Link>
          </div>
        </div>
      </section>
      <div className="shell planner-wrap">
        <TripPlanner destinations={destinations.map(({ slug, title }) => ({ slug, title }))} today={sriLankanDate()} />
      </div>
      <section className="shell section-space home-intro">
        <div><p className="eyebrow">A journey of your own</p><h2>Experience Sri Lanka beyond expectations.</h2>
          <p>{site.about}</p><Link href="/about" className="text-link">About our approach <ArrowUpRight size={17} aria-hidden /></Link></div>
        {introPhoto && <TravelImage media={introPhoto} className="intro-photo" sizes="(max-width: 650px) calc(100vw - 2rem), (max-width: 1276px) calc(46vw - 3rem), 538px" />}
      </section>
      <section className="section-tint" id="destinations"><div className="shell section-space">
        <div className="section-heading"><div><p className="eyebrow">Where to go</p><h2>Landscapes worth lingering in.</h2></div><Link href="/destinations" className="text-link">All destinations <ArrowUpRight size={17} aria-hidden /></Link></div>
        <div className="catalog-grid">{destinations.map((item) => <CatalogCard key={item.id} collection="destinations" item={item} />)}</div>
      </div></section>
      <section className="shell section-space">
        <div className="section-heading"><div><p className="eyebrow">Routes through the island</p><h2>Find the shape of your journey.</h2></div><Link href="/tours" className="text-link">All tours <ArrowUpRight size={17} aria-hidden /></Link></div>
        <div className="catalog-grid">{tours.map((item) => <CatalogCard key={item.id} collection="tours" item={item} />)}</div>
      </section>
      <section className="section-tint"><div className="shell section-space">
        <div className="section-heading"><div><p className="eyebrow">What to do</p><h2>Travel for what you love.</h2></div><Link href="/experiences" className="text-link">All experiences <ArrowUpRight size={17} aria-hidden /></Link></div>
        <div className="catalog-grid">{experiences.map((item) => <CatalogCard key={item.id} collection="experiences" item={item} />)}</div>
      </div></section>
      <section className="shell section-space">
        <div className="section-heading"><h2>Make every day count.</h2></div>
        <div className="catalog-grid advantages">
          <article><Compass aria-hidden /><h3>Start with your interests</h3><p>Tell us whether you’d rather walk, watch wildlife, explore historic sites or spend more time on the coast.</p></article>
          <article><Map aria-hidden /><h3>Choose your pace</h3><p>Decide how long you want to stay in each place and how often you want to move.</p></article>
          <article><Route aria-hidden /><h3>Plan the details together</h3><p>Use your inquiry to discuss travel dates, transfers and the kind of accommodation you prefer.</p></article>
        </div>
      </section>
      {!!photos.length && <section className="section-tint"><div className="shell section-space">
        <div className="section-heading"><h2>Postcards from Sri Lanka.</h2><Link href="/gallery" className="text-link">View the gallery <ArrowUpRight size={17} aria-hidden /></Link></div>
        <Lightbox images={photos.slice(0, 6).map(({ media }) => media)} />
      </div></section>}
      {!!reviews.length && <section className="shell section-space">
        <div className="section-heading"><h2>From our travelers.</h2></div>
        <div className="catalog-grid">{reviews.map((review) => <figure className="catalog-card catalog-card-body" key={review.id}>
          <p className="eyebrow">{review.sample ? "Demo testimonial · " : ""}{review.rating} / 5</p>
          <blockquote>{review.review}</blockquote>
          {review.photo && <TravelImage media={review.photo} sizes="56px" className="mt-3 size-14 rounded-full object-cover" />}
          <figcaption>{review.name} · {review.country}</figcaption>
        </figure>)}</div>
      </section>}
      <section className={closingPhoto ? "final-cta with-image" : "final-cta"}>
        {closingPhoto && <TravelImage media={closingPhoto} sizes="100vw" />}
        <div className="shell section-space">
        <h2>{site.ctaTitle}</h2><p>{site.ctaCopy}</p>
        <div className="hero-actions"><Link className="button-gold" href="/contact">Plan your journey <ArrowUpRight aria-hidden size={17} /></Link><Link className="button-outline" href="/contact#content">Contact our travel team</Link></div>
      </div></section>
    </main>
  );
}
