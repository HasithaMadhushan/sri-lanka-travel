import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CatalogCard } from "@/components/catalog-card";
import { collections, getCatalog, isCollection } from "@/lib/catalog";

type Props = {
  params: Promise<{ collection: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { collection } = await params;
  if (!isCollection(collection)) notFound();
  return { title: collections[collection].title, description: collections[collection].intro, alternates: { canonical: `/${collection}` } };
}

export default async function CollectionPage({ params, searchParams }: Props) {
  const { collection } = await params;
  if (!isCollection(collection)) notFound();
  const [catalog, query] = await Promise.all([getCatalog(), searchParams]);
  const field = (key: string) => typeof query[key] === "string" ? query[key].slice(0, 120) : "";
  const term = field("q");
  const category = field("category");
  const duration = field("duration");
  const place = field("destination");
  const sort = field("sort");
  const items = catalog[collection];
  const categories = [...new Set(items.flatMap((item) => "category" in item ? [item.category] : []))].sort();
  const durations = [...new Set(catalog.tours.map(({ duration }) => duration))].sort((a, b) => a - b);
  const filtered = items.filter((item) => {
    if (term && !`${item.title} ${item.summary}`.toLowerCase().includes(term.toLowerCase())) return false;
    if (category && "category" in item && item.category !== category) return false;
    if ("duration" in item) {
      if (duration && item.duration !== Number(duration)) return false;
      if (place && !item.destinations.some(({ destination }) => destination.slug === place)) return false;
    }
    return true;
  }).sort((a, b) => {
    if (sort === "title") return a.title.localeCompare(b.title);
    if ("duration" in a && "duration" in b && sort === "longest") return b.duration - a.duration;
    return 0;
  });

  return (
    <main>
      <section className="page-intro"><div className="shell">
        <p className="eyebrow">Explore Sri Lanka</p>
        <h1>{collections[collection].title}</h1>
        <p>{collections[collection].intro}</p>
      </div></section>
      <section className="shell section-space" aria-label="Browse results">
        <form className="filter-bar" method="get">
          <label>Search<input name="q" defaultValue={term} placeholder={`Search ${collection}`} /></label>
          {!!categories.length && <label>Category<select name="category" defaultValue={category}><option value="">All categories</option>{categories.map((entry) => <option key={entry}>{entry}</option>)}</select></label>}
          {collection === "tours" && <>
            <label>Duration<select name="duration" defaultValue={duration}><option value="">Any duration</option>{durations.map((entry) => <option value={entry} key={entry}>{entry} days</option>)}</select></label>
            <label>Destination<select name="destination" defaultValue={place}><option value="">Any destination</option>{catalog.destinations.map((entry) => <option key={entry.slug} value={entry.slug}>{entry.title}</option>)}</select></label>
            <label>Sort<select name="sort" defaultValue={sort}><option value="">Shortest first</option><option value="longest">Longest first</option><option value="title">Name A–Z</option></select></label>
          </>}
          <button className="button-solid" type="submit">Apply filters</button>
          {(term || category || duration || place || sort) && <Link href={`/${collection}`}>Clear filters</Link>}
        </form>
        {filtered.length
          ? <div className="catalog-grid">{filtered.map((item) => <CatalogCard key={item.slug} item={item} collection={collection} />)}</div>
          : <p>No matching trips or places are available. <Link href="/contact" className="text-link">Ask us about your plans</Link></p>}
      </section>
    </main>
  );
}
