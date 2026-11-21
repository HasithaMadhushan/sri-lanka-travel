import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { database } from "@/lib/db";
import { saveTestimonial } from "../actions";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ result?: string }> };

export default async function TestimonialEditor({ params, searchParams }: Props) {
  await requireStaff(true);
  const [{ id }, { result }] = await Promise.all([params, searchParams]);
  const db = database();
  const [entry, media] = await Promise.all([
    id === "new" ? null : db.testimonial.findUnique({ where: { id } }),
    db.media.findMany({ orderBy: { alt: "asc" }, select: { id: true, alt: true } }),
  ]);
  if (id !== "new" && !entry) notFound();

  return <main className="admin-content">
    <Link className="text-link" href="/admin/testimonials">All testimonials</Link>
    <h1>{entry ? "Edit testimonial" : "Create testimonial"}</h1>
    {result === "saved" && <p role="status">Testimonial saved.</p>}
    {result === "invalid" && <p role="alert">Check the required fields, rating and selected photo.</p>}
    {result === "approval" && <p role="alert">Approve the genuine review before publishing it.</p>}
    <form className="admin-editor" action={saveTestimonial.bind(null, id)}>
      <section>
        <h2>Traveler review</h2>
        <label>Name<input required name="name" maxLength={120} defaultValue={entry?.name} /></label>
        <label>Country<input required name="country" maxLength={100} defaultValue={entry?.country} /></label>
        <label>Rating out of five<input required name="rating" type="number" min={1} max={5} defaultValue={entry?.rating ?? 5} /></label>
        <label>Review<textarea required name="review" maxLength={1800} rows={5} defaultValue={entry?.review} /></label>
        <label>Photo<select name="photoId" defaultValue={entry?.photoId || ""}>
          <option value="">No photo</option>{media.map(({ id, alt }) => <option key={id} value={id}>{alt}</option>)}
        </select></label>
        <label className="admin-check"><input name="sample" type="checkbox" defaultChecked={entry?.sample} /> Demo testimonial</label>
        <label className="admin-check"><input name="approved" type="checkbox" defaultChecked={entry?.approved} /> Approved genuine review</label>
        <label className="admin-check"><input name="published" type="checkbox" defaultChecked={entry?.published} /> Published</label>
      </section>
      <button className="button-solid">Save testimonial</button>
    </form>
  </main>;
}
