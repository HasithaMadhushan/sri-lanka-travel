import { notFound } from "next/navigation";
import photos from "@/lib/preview-media.json";

export const metadata = { title: "Preview Photo Credits", robots: { index: false, follow: false } };

export default function PhotoCredits() {
  if (process.env.PREVIEW_CONTENT !== "true" || process.env.VERCEL_ENV === "production") notFound();
  return <main>
    <section className="page-intro"><div className="shell"><h1>Photo credits</h1><p>Preview photographs are resized, compressed and may be cropped in the layout.</p></div></section>
    <div className="shell section-space detail-copy">
      {Object.values(photos).map((photo) => <section key={photo.url}>
        <h2>{photo.alt}</h2>
        <p>{photo.attribution} · <a href={photo.source}>Original photograph</a> · {photo.licenseUrl ? <a href={photo.licenseUrl}>{photo.license}</a> : photo.license}</p>
      </section>)}
    </div>
  </main>;
}
