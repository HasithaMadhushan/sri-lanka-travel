import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { TravelImage, type TravelMedia } from "@/components/travel-media";
import { demoEnabled } from "@/lib/preview";
import { type Collection } from "@/lib/catalog";

type CatalogItem = {
  slug: string; title: string; summary: string; cover: TravelMedia | null; sample: boolean;
  location?: string; duration?: number; category?: string; price?: { toString(): string } | null; currency?: string | null;
};

export function CatalogCard({ collection, item }: { collection: Collection; item: CatalogItem }) {
  const detail = `/${collection}/${item.slug}`;
  return (
    <article className="catalog-card">
      {item.cover && (
        <Link href={detail} tabIndex={-1} aria-hidden="true" className="catalog-card-image">
          <TravelImage media={item.cover} />
        </Link>
      )}
      <div className="catalog-card-body">
        <p className="eyebrow">{[item.duration && `${item.duration} days`, item.location || item.category, item.sample && !demoEnabled() && "Sample"].filter(Boolean).join(" · ")}</p>
        <h3><Link href={detail}>{item.title}</Link></h3>
        <p>{item.summary}</p>
        {item.price && item.currency && !item.sample && <p>From {item.currency} {item.price.toString()}</p>}
        <ArrowUpRight className="catalog-card-arrow" aria-hidden size={19} />
        {collection === "tours" && !demoEnabled() && <div className="card-links">
          <Link className="text-link" href={`/contact?tour=${item.slug}`}>Inquire about this tour</Link>
        </div>}
      </div>
    </article>
  );
}
