import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { database } from "@/lib/db";
import { guideLanguageNames, guidePath, guideTranslationLanguages } from "@/lib/guide-languages";
import { saveGuide, saveGuideTranslation } from "../actions";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ result?: string }> };
const feedback: Record<string, string> = {
  saved: "Travel guide saved.",
  invalid: "Check the required fields. Use lowercase letters, numbers and hyphens for the slug.",
  duplicate: "That guide URL is already in use.",
  unavailable: "The guide or a selected item changed while you were saving. Check the current values and try again.",
  "translation-saved": "Translation saved.",
  "translation-invalid": "Enter the translated title, summary and article body.",
};

export default async function GuideEditor({ params, searchParams }: Props) {
  await requireStaff(true);
  const [{ id }, { result }] = await Promise.all([params, searchParams]);
  const db = database();
  const [guide, media, destinations] = await Promise.all([
    id === "new" ? null : db.guide.findUnique({ where: { id }, include: { translations: true } }),
    db.media.findMany({ orderBy: { alt: "asc" }, select: { id: true, alt: true } }),
    db.destination.findMany({ orderBy: { title: "asc" }, select: { id: true, title: true, published: true, archivedAt: true, sample: true } }),
  ]);
  if (id !== "new" && !guide) notFound();

  return <main className="admin-content">
    <Link className="text-link" href="/admin/guides">Back to travel guides</Link>
    <h1>{guide?.title ?? "Create travel guide"}</h1>
    {result && Object.hasOwn(feedback, result) && <p role={result.endsWith("saved") ? "status" : "alert"}>{feedback[result]}</p>}
    {guide?.published && <Link className="text-link" href={`/guides/${guide.slug}`}>View published guide</Link>}
    <form action={saveGuide.bind(null, id)} className="admin-editor">
      <section>
        <h2>Guide content</h2>
        <label>Title<input name="title" required maxLength={140} defaultValue={guide?.title} /></label>
        <label>URL slug<input name="slug" required minLength={2} maxLength={100} pattern="[a-z0-9]+(-[a-z0-9]+)*" defaultValue={guide?.slug} readOnly={Boolean(guide?.publishedAt)} /></label>
        <p>Once published, the guide keeps this URL.</p>
        <label>Author name<input name="author" required maxLength={100} defaultValue={guide?.author} /></label>
        <label>Summary<textarea name="summary" required rows={3} maxLength={350} defaultValue={guide?.summary} /></label>
        <label>Article body<textarea name="body" required rows={14} maxLength={20000} defaultValue={guide?.body} aria-describedby="guide-body-format" /></label>
        <p id="guide-body-format">Separate paragraphs with a blank line. Start a block with ## followed by a space for a section heading.</p>
        <label>Cover image<select name="coverId" defaultValue={guide?.coverId ?? ""}>
          <option value="">No cover selected</option>{media.map(({ id, alt }) => <option key={id} value={id}>{alt}</option>)}
        </select></label>
        <label>Related destination<select name="destinationId" defaultValue={guide?.destinationId ?? ""}>
          <option value="">No related destination</option>{destinations.map((destination) => (
            <option key={destination.id} value={destination.id}>
              {destination.title}{(!destination.published || destination.archivedAt || destination.sample) && " (hidden on public guides)"}
            </option>
          ))}
        </select></label>
      </section>
      <section>
        <h2>Visibility</h2>
        <label className="admin-check"><input type="checkbox" name="published" defaultChecked={guide?.published} /> Published</label>
      </section>
      <button className="button-solid">Save guide</button>
    </form>
    {guide && <section id="translations">
      <h2>Guide translations</h2>
      <p>Translations are public when both the original guide and the translation are published. The cover and author are shared with the original guide.</p>
      {guideTranslationLanguages.map((language) => {
        const translation = guide.translations.find((entry) => entry.language === language);
        return <details key={language}>
          <summary>{guideLanguageNames[language]}</summary>
          {guide.published && translation?.published && <Link className="text-link" href={guidePath(guide.slug, language)}>View published translation</Link>}
          <form aria-label={guideLanguageNames[language]} action={saveGuideTranslation.bind(null, guide.id, language)} className="admin-editor">
            <section>
              <label>Title<input name="title" lang={language} required maxLength={140} defaultValue={translation?.title} /></label>
              <label>Summary<textarea name="summary" lang={language} required rows={3} maxLength={350} defaultValue={translation?.summary} /></label>
              <label>Article body<textarea name="body" lang={language} required rows={12} maxLength={20000} defaultValue={translation?.body} /></label>
              <label className="admin-check"><input type="checkbox" name="published" defaultChecked={translation?.published} /> Published</label>
            </section>
            <button className="button-solid">Save translation</button>
          </form>
        </details>;
      })}
    </section>}
  </main>;
}
