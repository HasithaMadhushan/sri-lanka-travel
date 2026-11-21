import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { getSiteSeo } from "@/lib/site-seo";
import { saveSiteSeo } from "./actions";

export default async function SeoSettings({ searchParams }: { searchParams: Promise<{ result?: string }> }) {
  await requireStaff(true);
  const [seo, { result }] = await Promise.all([getSiteSeo(), searchParams]);
  return <main className="admin-content">
    <h1>SEO management</h1>
    {result === "saved" && <p role="status">Homepage metadata updated.</p>}
    {result === "invalid" && <p role="alert">Check field lengths and use HTTPS for URLs.</p>}
    <form className="admin-editor" action={saveSiteSeo}>
      <section>
        <h2>Homepage metadata</h2>
        <label>SEO title<input name="title" maxLength={120} defaultValue={seo.title} /></label>
        <label>Meta description<textarea name="description" maxLength={350} defaultValue={seo.description} /></label>
        <label>Canonical HTTPS URL<input name="canonical" type="url" defaultValue={seo.canonical} /></label>
      </section>
      <section>
        <h2>Social sharing</h2>
        <label>Social title<input name="socialTitle" maxLength={120} defaultValue={seo.socialTitle} /></label>
        <label>Social description<textarea name="socialDescription" maxLength={350} defaultValue={seo.socialDescription} /></label>
        <label>Social image HTTPS URL<input name="image" type="url" defaultValue={seo.image} /></label>
      </section>
      <button className="button-solid">Save homepage metadata</button>
    </form>
    <section>
      <h2>Catalog metadata</h2>
      <p className="mb-3">Open a catalog entry to edit its search and social metadata.</p>
      <nav aria-label="Catalog SEO" className="card-links">
        <Link className="text-link" href="/admin/catalog/destinations">Destinations</Link>
        <Link className="text-link" href="/admin/catalog/tours">Tours</Link>
        <Link className="text-link" href="/admin/catalog/experiences">Experiences</Link>
      </nav>
    </section>
  </main>;
}
