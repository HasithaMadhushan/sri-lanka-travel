import Link from "next/link";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { database } from "@/lib/db";

export default async function Customers({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  await requireStaff();
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 120) : "";
  const page = z.coerce.number().int().min(1).max(1000).catch(1).parse(params.page);
  const limit = 30;
  const customers = await database().customer.findMany({
    where: q ? { OR: [
      { name: { contains: q, mode: "insensitive" } },
      { email: { contains: q, mode: "insensitive" } },
      { country: { contains: q, mode: "insensitive" } },
    ] } : undefined,
    orderBy: [{ name: "asc" }, { id: "asc" }],
    include: { _count: { select: { inquiries: true } } },
    skip: (page - 1) * limit, take: limit + 1,
  });
  const url = (page: number) => `/admin/customers?${new URLSearchParams({ q, page: String(page) })}`;
  return <main className="admin-content">
    <h1>Customers</h1>
    <form className="filter-bar" method="get">
      <label>Search<input name="q" defaultValue={q} placeholder="Name, email or country" /></label>
      <button className="button-solid">Search</button>
    </form>
    {customers.length ? <div className="admin-table"><table>
      <thead><tr><th scope="col">Name</th><th scope="col">Email</th><th scope="col">Country</th><th scope="col">Inquiries</th></tr></thead>
      <tbody>{customers.slice(0, limit).map((customer) => <tr key={customer.id}>
        <td><Link className="text-link" href={`/admin/customers/${customer.id}`}>{customer.name}</Link></td>
        <td>{customer.email}</td><td>{customer.country}</td><td>{customer._count.inquiries}</td>
      </tr>)}</tbody>
    </table></div> : <p>No customers match this search.</p>}
    <nav className="card-links" aria-label="Customer pages">
      {page > 1 && <Link className="text-link" href={url(page - 1)}>Previous page</Link>}
      {customers.length > limit && <Link className="text-link" href={url(page + 1)}>Next page</Link>}
    </nav>
  </main>;
}
