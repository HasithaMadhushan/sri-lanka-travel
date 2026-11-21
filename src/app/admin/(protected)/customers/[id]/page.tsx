import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { database } from "@/lib/db";
import { updateCustomer } from "../actions";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ result?: string; page?: string }>;
};

export default async function CustomerPage({ params, searchParams }: Props) {
  await requireStaff();
  const [{ id }, { result, page: rawPage }] = await Promise.all([params, searchParams]);
  const page = z.coerce.number().int().min(1).max(1000).catch(1).parse(rawPage);
  const limit = 30;
  const record = await database().customer.findUnique({
    where: { id },
    include: { inquiries: {
      select: { id: true, reference: true, preferredPlace: true, status: true, createdAt: true },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip: (page - 1) * limit, take: limit + 1,
    } },
  });
  if (!record) notFound();

  return <main className="admin-content">
    <Link className="text-link" href="/admin/customers">All customers</Link>
    <h1>{record.name}</h1>
    <section>
      <h2>Contact details</h2>
      <p className="mb-4"><a className="text-link" href={`mailto:${record.email}`}>{record.email}</a></p>
      <form action={updateCustomer} className="filter-bar">
        <input type="hidden" name="id" value={id} />
        <label>Name<input name="name" required minLength={2} maxLength={120} defaultValue={record.name} /></label>
        <label>Phone<input name="phone" type="tel" required minLength={7} maxLength={30} defaultValue={record.phone} /></label>
        <label>Country<input name="country" required minLength={2} maxLength={100} defaultValue={record.country} /></label>
        <button className="button-solid">Save contact details</button>
      </form>
      {result === "saved" && <p role="status">Contact details updated.</p>}
      {result === "invalid" && <p role="alert">Check the name, telephone number and country.</p>}
    </section>
    <section>
      <h2>Inquiry history</h2>
      {record.inquiries.length ? <div className="admin-table"><table>
        <thead><tr><th scope="col">Reference</th><th scope="col">Destination</th><th scope="col">Status</th><th scope="col">Received</th></tr></thead>
        <tbody>{record.inquiries.slice(0, limit).map((inquiry) => <tr key={inquiry.id}>
          <td><Link className="text-link" href={`/admin/inquiries/${inquiry.id}`}>{inquiry.reference}</Link></td>
          <td>{inquiry.preferredPlace}</td><td>{inquiry.status.replaceAll("_", " ")}</td><td>{inquiry.createdAt.toISOString().slice(0, 10)}</td>
        </tr>)}</tbody>
      </table></div> : <p>No inquiries on this page.</p>}
      <nav className="card-links" aria-label="Inquiry history pages">
        {page > 1 && <Link className="text-link" href={`?page=${page - 1}`}>Previous page</Link>}
        {record.inquiries.length > limit && <Link className="text-link" href={`?page=${page + 1}`}>Next page</Link>}
      </nav>
    </section>
  </main>;
}
