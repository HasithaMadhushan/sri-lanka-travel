import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { database } from "@/lib/db";

export default async function Testimonials() {
  await requireStaff(true);
  const testimonials = await database().testimonial.findMany({ orderBy: { createdAt: "desc" } });
  return <main className="admin-content">
    <h1>Testimonials</h1>
    <Link className="text-link" href="/admin/testimonials/new">Create testimonial</Link>
    {testimonials.length ? <div className="admin-table"><table>
      <thead><tr><th scope="col">Name</th><th scope="col">Country</th><th scope="col">Rating</th><th scope="col">Visibility</th></tr></thead>
      <tbody>{testimonials.map((item) => <tr key={item.id}>
        <td><Link className="text-link" href={`/admin/testimonials/${item.id}`}>{item.name}</Link></td>
        <td>{item.country}</td><td>{item.rating}/5</td>
        <td>{item.published ? "Published" : "Draft"} · {item.sample ? "Sample" : item.approved ? "Approved" : "Pending approval"}</td>
      </tr>)}</tbody>
    </table></div> : <p>No testimonials have been added.</p>}
  </main>;
}
