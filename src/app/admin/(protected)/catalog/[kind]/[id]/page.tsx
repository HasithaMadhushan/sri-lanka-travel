import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { database } from "@/lib/db";
import { saveCatalogEntry } from "../../actions";
import { OrderedSelection } from "../../ordered-selection";
import { isKind, names } from "../../kinds";

type Props = { params: Promise<{ kind: string; id: string }>; searchParams: Promise<{ result?: string }> };
const feedback: Record<string, string> = {
  saved: "Catalog changes saved.",
  invalid: "Check the fields. Slugs use lowercase letters, numbers and hyphens. Set both coordinates or leave both blank. If supplied, itinerary rows must match the trip duration and use Title | Description. Set both price and currency together.",
  duplicate: "That slug is already in use in this section.",
  unavailable: "The entry or a selected asset is no longer available.",
};

export default async function CatalogEditor({ params, searchParams }: Props) {
  await requireStaff(true);
  const [{ kind, id }, { result }] = await Promise.all([params, searchParams]);
  if (!isKind(kind)) notFound();
  const db = database();
  const where = { id };
  const editing = id !== "new";
  const [destination, tour, experience, media, places, tours] = await Promise.all([
    editing && kind === "destinations" ? db.destination.findUnique({ where, include: { images: { orderBy: { position: "asc" } } } }) : null,
    editing && kind === "tours" ? db.tour.findUnique({ where, include: { images: { orderBy: { position: "asc" } }, destinations: { orderBy: { position: "asc" } }, itinerary: { orderBy: { day: "asc" } } } }) : null,
    editing && kind === "experiences" ? db.experience.findUnique({ where, include: { destinations: { select: { id: true } }, tours: { select: { id: true } } } }) : null,
    db.media.findMany({ orderBy: { alt: "asc" }, select: { id: true, alt: true } }),
    kind !== "destinations" ? db.destination.findMany({ orderBy: { title: "asc" }, select: { id: true, title: true, archivedAt: true } }) : [],
    kind === "experiences" ? db.tour.findMany({ orderBy: { title: "asc" }, select: { id: true, title: true, archivedAt: true } }) : [],
  ]);
  const entry = destination ?? tour ?? experience;
  if (editing && !entry) notFound();
  const selectedImages = (destination?.images ?? tour?.images ?? []).map(({ mediaId }) => mediaId);
  const selectedPlaces = (tour?.destinations.map(({ destinationId }) => destinationId) ?? experience?.destinations.map(({ id }) => id)) ?? [];
  const seo = entry?.seo && typeof entry.seo === "object" && !Array.isArray(entry.seo) ? entry.seo : {};
  const seoValue = (key: string) => typeof seo[key] === "string" ? seo[key] : "";
  const path = `/admin/catalog/${kind}`;
  const action = saveCatalogEntry.bind(null, kind, id);
  return <main className="admin-content">
    <Link className="text-link" href={path}>Back to {kind}</Link>
    <h1>{entry ? entry.title : `Create ${names[kind].toLowerCase()}`}</h1>
    {result && Object.hasOwn(feedback, result) && <p role={result === "saved" ? "status" : "alert"}>{feedback[result]}</p>}
    {entry?.archivedAt ? <form action={action}><p>This entry is archived. Restore it as a draft to edit it.</p><button className="button-solid" name="command" value="restore">Restore as draft</button></form> : <>
      <form action={action} className="admin-editor">
        <section>
          <h2>Details</h2>
          <label>Title<input name="title" required maxLength={140} defaultValue={entry?.title} /></label>
          <label>Slug<input name="slug" required minLength={2} maxLength={100} pattern="[a-z0-9]+(-[a-z0-9]+)*" defaultValue={entry?.slug} /></label>
          <label>Summary<textarea name="summary" required maxLength={350} defaultValue={entry?.summary} /></label>
          <label>Description<textarea name="description" required rows={5} maxLength={12000} defaultValue={entry?.description} /></label>
          <label>Cover image<select name="coverId" defaultValue={entry?.coverId || ""}>
            <option value="">No cover selected</option>{media.map(({ id, alt }) => <option key={id} value={id}>{alt}</option>)}
          </select></label>
          {kind !== "experiences" && <>
            <label>Category<input name="category" required maxLength={80} defaultValue={destination?.category ?? tour?.category} /></label>
            <OrderedSelection name="images" label="Gallery images" initial={selectedImages} options={media.map(({ id, alt }) => ({ id, label: alt }))} />
          </>}
        </section>
        {kind === "destinations" && <section>
          <h2>Destination guide</h2>
          <label>Location<input name="location" required maxLength={120} defaultValue={destination?.location} /></label>
          <label>Map latitude<input type="number" name="latitude" min={-90} max={90} step="any" defaultValue={destination?.latitude ?? ""} /></label>
          <label>Map longitude<input type="number" name="longitude" min={-180} max={180} step="any" defaultValue={destination?.longitude ?? ""} /></label>
          <label>Things to do, one per line<textarea name="thingsToDo" defaultValue={destination?.thingsToDo.join("\n")} /></label>
          <label>Attractions, one per line<textarea name="attractions" defaultValue={destination?.attractions.join("\n")} /></label>
          <label>Best time to visit<textarea name="bestTime" maxLength={1800} defaultValue={destination?.bestTime || ""} /></label>
          <label>Seasonal guidance source URL<input type="url" name="seasonSource" defaultValue={destination?.seasonSource || ""} /></label>
          <label>Travel tips, one per line<textarea name="tips" defaultValue={destination?.tips.join("\n")} /></label>
        </section>}
        {kind === "tours" && <section>
          <h2>Itinerary and price</h2>
          <label>Duration in days<input type="number" name="duration" required min={1} max={90} defaultValue={tour?.duration} /></label>
          <label>Itinerary, one Title | Description per day<textarea name="itinerary" rows={8} defaultValue={tour?.itinerary.map(({ title, description }) => `${title} | ${description}`).join("\n")} /></label>
          <label>Included services, one per line<textarea name="included" defaultValue={tour?.included.join("\n")} /></label>
          <label>Excluded services, one per line<textarea name="excluded" defaultValue={tour?.excluded.join("\n")} /></label>
          <label>Accommodation<textarea name="accommodation" maxLength={2400} defaultValue={tour?.accommodation || ""} /></label>
          <label>Starting price<input name="price" inputMode="decimal" defaultValue={tour?.price?.toString()} /></label>
          <label>Currency code<input name="currency" maxLength={3} defaultValue={tour?.currency || ""} /></label>
        </section>}
        {kind !== "destinations" && <section>
          <h2>{kind === "tours" ? "Destinations along the route" : "Experience highlights and related content"}</h2>
          {kind === "experiences" && <label>Highlights, one per line<textarea name="highlights" defaultValue={experience?.highlights.join("\n")} /></label>}
          <OrderedSelection name="places" label="Destinations" initial={selectedPlaces} options={places.map((place) => ({
            id: place.id, label: place.title + (place.archivedAt ? " (archived)" : ""),
          }))} />
          {kind === "experiences" && <label>Related tours<select multiple name="tours" size={5} defaultValue={experience?.tours.map(({ id }) => id) || []}>
            {tours.map((tour) => <option key={tour.id} value={tour.id}>{tour.title}{tour.archivedAt ? " (archived)" : ""}</option>)}
          </select></label>}
        </section>}
        <section>
          <h2>Search and social metadata</h2>
          <label>SEO title<input name="seo-title" maxLength={120} defaultValue={seoValue("title")} /></label>
          <label>Meta description<textarea name="seo-description" maxLength={350} defaultValue={seoValue("description")} /></label>
          <label>Canonical URL<input type="url" name="seo-canonical" defaultValue={seoValue("canonical")} /></label>
          <label>Social image HTTPS URL<input type="url" name="seo-image" defaultValue={seoValue("image")} /></label>
          <label>Social title<input name="seo-socialTitle" maxLength={120} defaultValue={seoValue("socialTitle")} /></label>
          <label>Social description<textarea name="seo-socialDescription" maxLength={350} defaultValue={seoValue("socialDescription")} /></label>
        </section>
        <section>
          <h2>Visibility</h2>
          <label className="admin-check"><input type="checkbox" name="published" defaultChecked={entry?.published} /> Published</label>
          <label className="admin-check"><input type="checkbox" name="sample" defaultChecked={entry?.sample} /> Sample content</label>
        </section>
        <button className="button-solid">Save {names[kind].toLowerCase()}</button>
      </form>
      {entry && <details className="admin-archive">
        <summary>Archive this entry</summary>
        <p>Archive it to hide it from the website and preserve its history.</p>
        <form action={action}><button className="button-solid" name="command" value="archive">Confirm archive</button></form>
      </details>}
    </>}
  </main>;
}
