import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { database } from "@/lib/db";

export default async function AdminGuidesPage() {
  await requireStaff(true);
  const guides = await database().guide.findMany({
    select: { id: true, title: true, published: true },
    orderBy: { updatedAt: "desc" },
  });

  return <main className="admin-content">
    <h1>Travel guides</h1>
    <div><Link className="button-solid" href="/admin/guides/new">Create guide</Link></div>
    {guides.length ? (
      <div className="admin-table">
        <table className="w-full">
          <thead><tr><th scope="col">Guide</th><th scope="col">Status</th></tr></thead>
          <tbody>{guides.map((guide) => (
            <tr key={guide.id}>
              <td><Link className="text-link" href={`/admin/guides/${guide.id}`}>{guide.title}</Link></td>
              <td>{guide.published ? "Published" : "Draft"}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    ) : <p>No travel guides yet.</p>}
  </main>;
}
