import Link from "next/link";
import { notFound } from "next/navigation";
import { TravelImage } from "@/components/travel-media";
import { requireStaff } from "@/lib/auth";
import { database } from "@/lib/db";
import { removeGalleryEntry, saveGalleryPhoto } from "../actions";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ result?: string }> };
const messages: Record<string, string> = {
  saved: "Gallery photo saved.", invalid: "Check the required fields, caption and source URL.",
  "invalid-photo": "Choose a JPEG, PNG or WebP photo up to 3 MB.",
  unconfigured: "Cloudinary credentials are required before uploading.",
  "upload-failed": "The photo could not be uploaded or saved. Check the image and try again.",
};

export default async function GalleryEditor({ params, searchParams }: Props) {
  await requireStaff(true);
  const [{ id }, { result }] = await Promise.all([params, searchParams]);
  const photo = id === "new" ? null : await database().galleryImage.findUnique({ where: { id }, include: { media: true } });
  if (id !== "new" && !photo) notFound();

  return <main className="admin-content">
    <Link className="text-link" href="/admin/gallery">All photos</Link>
    <h1>{photo ? "Edit gallery photo" : "Upload a photo"}</h1>
    {result && Object.hasOwn(messages, result) && <p role={result === "saved" ? "status" : "alert"}>{messages[result]}</p>}
    {photo && <TravelImage media={photo.media} className="w-full max-w-sm" sizes="384px" />}
    <form className="admin-editor" action={saveGalleryPhoto.bind(null, id)}>
      <section>
        <h2>Photo details</h2>
        {!photo && <label>Photo file (maximum 3 MB)<input type="file" name="file" required accept="image/jpeg,image/png,image/webp" /></label>}
        <label>Alt text<input name="alt" required minLength={2} maxLength={180} defaultValue={photo?.media.alt} /></label>
        <label>Caption<textarea name="caption" maxLength={350} defaultValue={photo?.media.caption || ""} /></label>
        <label>Category<input name="category" required maxLength={80} defaultValue={photo?.category} /></label>
        <label>Display order<input name="position" type="number" min={0} max={100000} defaultValue={photo?.position || 0} /></label>
        <label>Source URL<input name="source" type="url" defaultValue={photo?.media.source || ""} /></label>
        <label>License<input name="license" maxLength={120} defaultValue={photo?.media.license || ""} /></label>
        <label>Attribution<input name="attribution" maxLength={250} defaultValue={photo?.media.attribution || ""} /></label>
        <label className="admin-check"><input name="featured" type="checkbox" defaultChecked={photo?.featured} /> Featured</label>
        <label className="admin-check"><input name="published" type="checkbox" defaultChecked={photo?.published} /> Published</label>
        <label className="admin-check"><input name="sample" type="checkbox" defaultChecked={photo?.sample} /> Sample content</label>
      </section>
      <button className="button-solid">{photo ? "Save photo" : "Upload photo"}</button>
    </form>
    {photo && <details className="admin-archive">
      <summary>Remove from gallery</summary>
      <p>The asset stays in the media library for pages that use it.</p>
      <form action={removeGalleryEntry.bind(null, id)}><button className="button-solid">Confirm removal</button></form>
    </details>}
  </main>;
}
