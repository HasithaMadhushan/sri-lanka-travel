import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { TravelImage } from "@/components/travel-media";
import { getCatalog } from "@/lib/catalog";
import { sriLankanDate } from "@/lib/inquiry-schema";
import { getSite } from "@/lib/site";
import { getSiteSeo } from "@/lib/site-seo";
import { getGallery, getTestimonials } from "@/lib/public-gallery";
import { Lightbox } from "@/components/lightbox";
import { TripPlanner } from "@/components/trip-planner";
import { StructuredData } from "@/components/structured-data";
import { demoEnabled, previewEnabled } from "@/lib/preview";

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
  const demo = demoEnabled();
  const editorialPhotos = demo
    ? ["/travel/mirissa.webp", "/travel/anuradhapura.webp", "/travel/nuwara-eliya.webp"]
        .flatMap((url) => photos.filter(({ media }) => media.url === url))
    : photos.slice(0, 3);
  const publishedReviews = reviews.filter((review) => !demo || !review.sample);
  const featured = ["ella", "galle", "yala"].flatMap((slug) => destinations.filter((place) => place.slug === slug));
  const selectedPlaces = featured.length ? featured : destinations.slice(0, 3);
  const teaCountry = experiences.find(({ slug }) => slug === "tea-country");
  const experiencePhoto = teaCountry?.cover || experiences.find(({ cover }) => cover)?.cover;
  return (
    <main>
      {base && !previewEnabled() && <StructuredData value={{
        "@context": "https://schema.org", "@type": "TravelAgency", name: site.brand, url: base,
        ...(site.email ? { email: site.email } : {}), ...(site.phone ? { telephone: site.phone } : {}),
      }} />}
      <section className="home-hero">
        <div className="shell editorial-hero">
          <div className="hero-copy">
            <h1>{site.heroTitle}</h1>
            <p>{site.heroCopy}</p>
            <div className="hero-actions">
              <Link className="button-gold" href="/tours">Explore the journeys <ArrowRight aria-hidden size={18} /></Link>
              {!demo && <Link className="hero-secondary" href="/contact">Plan a trip <ArrowUpRight aria-hidden size={16} /></Link>}
            </div>
          </div>
          {site.heroImage && <figure className="hero-plate">
            <TravelImage media={site.heroImage} sizes="(max-width: 760px) 100vw, 60vw" priority />
            <figcaption>{demo ? "Lion Rock, Sigiriya" : site.heroImage.alt}</figcaption>
          </figure>}
        </div>
      </section>
      {!demo && <div className="shell planner-wrap">
        <TripPlanner destinations={destinations.map(({ slug, title }) => ({ slug, title }))} today={sriLankanDate()} />
      </div>}
      {!!selectedPlaces.length && <section className="shell section-space" id="destinations">
        <div className="section-heading"><h2>Places to go</h2><Link href="/destinations" className="text-link">All destinations <ArrowUpRight size={17} aria-hidden /></Link></div>
        <div className="destination-edit">
          {selectedPlaces.map((place) => <article key={place.id}>
            <Link href={`/destinations/${place.slug}`} className="destination-feature">
              {place.cover && <div className="editorial-image"><TravelImage media={place.cover} sizes="(max-width: 650px) 100vw, 44vw" /></div>}
              <div className="destination-caption"><div><p>{place.category}</p><h3>{place.title}</h3></div><ArrowUpRight size={21} aria-hidden /></div>
            </Link>
          </article>)}
        </div>
      </section>}
      {!!tours.length && <section className="journey-edit">
        <div className="shell section-space journey-layout">
          <div className="journey-heading">
            <h2>Sri Lanka itineraries</h2>
            <p>Compare routes by duration and the places you want to visit.</p>
            <Link href="/tours" className="text-link">Compare all journeys <ArrowUpRight size={17} aria-hidden /></Link>
          </div>
          <ul className="journey-list">
            {tours.slice(0, 4).map((tour) => <li key={tour.id}>
              <Link className="journey-row" href={`/tours/${tour.slug}`}>
                {tour.cover && <TravelImage media={tour.cover} sizes="104px" />}
                <div><p>{tour.duration} days <span>·</span> {tour.category}</p><h3>{tour.title}</h3></div>
                <ArrowUpRight size={20} aria-hidden />
              </Link>
            </li>)}
          </ul>
        </div>
      </section>}
      {!!experiences.length && <section className="shell section-space experience-edit">
        {experiencePhoto && <figure className="experience-plate">
          <TravelImage media={experiencePhoto} sizes="(max-width: 760px) 100vw, 51vw" />
          <figcaption>{experiencePhoto.alt}</figcaption>
        </figure>}
        <div>
          <h2>What to do in Sri Lanka</h2>
          <ul className="experience-links">{experiences.slice(0, 5).map((experience) => <li key={experience.id}>
            <Link href={`/experiences/${experience.slug}`}>{experience.title}<ArrowUpRight size={18} aria-hidden /></Link>
          </li>)}</ul>
          <Link href="/experiences" className="text-link">All experiences <ArrowRight size={17} aria-hidden /></Link>
        </div>
      </section>}
      {!!editorialPhotos.length && <section className="photo-edit">
        <div className="shell section-space">
          <div className="section-heading"><h2>Island in photographs</h2><Link href="/gallery" className="text-link">Open the gallery <ArrowUpRight size={17} aria-hidden /></Link></div>
          <Lightbox images={editorialPhotos.map(({ media }) => media)} />
        </div>
      </section>}
      {!!publishedReviews.length && <section className="shell section-space">
        <div className="section-heading"><h2>From our travelers.</h2></div>
        <div className="catalog-grid">{publishedReviews.map((review) => <figure className="catalog-card catalog-card-body" key={review.id}>
          <p className="eyebrow">{review.sample ? "Demo testimonial · " : ""}{review.rating} / 5</p>
          <blockquote>{review.review}</blockquote>
          {review.photo && <TravelImage media={review.photo} sizes="56px" className="mt-3 size-14 rounded-full object-cover" />}
          <figcaption>{review.name} · {review.country}</figcaption>
        </figure>)}</div>
      </section>}
      {!demo && <section className="final-cta"><div className="shell section-space">
        <h2>{site.ctaTitle}</h2><p>{site.ctaCopy}</p>
        <div className="hero-actions"><Link className="button-gold" href="/contact">Plan your journey <ArrowUpRight aria-hidden size={17} /></Link></div>
      </div></section>}
    </main>
  );
}
