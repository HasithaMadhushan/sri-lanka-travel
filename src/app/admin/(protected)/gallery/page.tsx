import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { database } from "@/lib/db";

export default async function GalleryAdmin() {
  await requireStaff(true);
  const photos = await database().galleryImage.findMany({ include: { media: true }, orderBy: [{ position: "asc" }, { createdAt: "desc" }] });
  return <main className="admin-content">
    <h1>Gallery management</h1>
    <Link className="text-link" href="/admin/gallery/new">Upload a photo</Link>
    {photos.length ? <div className="admin-table"><table>
      <thead><tr><th scope="col">Photo</th><th scope="col">Category</th><th scope="col">Visibility</th><th scope="col">Order</th></tr></thead>
      <tbody>{photos.map((photo) => <tr key={photo.id}>
        <td><Link className="text-link" href={`/admin/gallery/${photo.id}`}>{photo.media.alt}</Link></td>
        <td>{photo.category}</td><td>{photo.published ? "Published" : "Draft"}{photo.featured ? " · Featured" : ""}{photo.sample ? " · Sample" : ""}</td><td>{photo.position}</td>
      </tr>)}</tbody>
    </table></div> : <p>No photos have been added.</p>}
  </main>;
}
