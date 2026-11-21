import Link from "next/link";
import { z } from "zod";
import { InquiryStatus } from "@/generated/prisma/enums";
import { requireStaff } from "@/lib/auth";
import { database } from "@/lib/db";

export default async function Inquiries({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; page?: string }> }) {
  await requireStaff();
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 120) : "";
  const status = z.enum(InquiryStatus).safeParse(params.status).data;
  const pageIndex = z.coerce.number().int().min(1).max(1000).catch(1).parse(params.page);
  const limit = 30;
  const inquiries = await database().inquiry.findMany({
    where: { status, OR: q ? [
      { reference: { contains: q, mode: "insensitive" } },
      { name: { contains: q, mode: "insensitive" } },
      { email: { contains: q, mode: "insensitive" } },
    ] : undefined },
    skip: (pageIndex - 1) * limit, take: limit + 1,
    select: { id: true, reference: true, name: true, status: true, createdAt: true, preferredPlace: true },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });
  const pagination = (page: number) => `/admin/inquiries?${new URLSearchParams({ page: String(page), q, status: status || "" })}`;
  return <main className="admin-content">
    <h1>Booking inquiries</h1>
    <form className="filter-bar" method="get">
      <label>Search<input name="q" defaultValue={q} placeholder="Reference, name or email" /></label>
      <label>Status<select name="status" defaultValue={status}><option value="">All statuses</option>{Object.values(InquiryStatus).map((value) => <option key={value} value={value}>{value.replaceAll("_", " ")}</option>)}</select></label>
      <button className="button-solid">Apply filters</button>
    </form>
    {inquiries.length ? <div className="admin-table"><table>
      <thead><tr><th scope="col">Reference</th><th scope="col">Traveler</th><th scope="col">Destination</th><th scope="col">Status</th><th scope="col">Received</th></tr></thead>
      <tbody>{inquiries.slice(0, limit).map((row) => <tr key={row.id}>
        <td><Link className="text-link" href={`/admin/inquiries/${row.id}`}>{row.reference}</Link></td>
        <td>{row.name}</td><td>{row.preferredPlace}</td><td>{row.status.replaceAll("_", " ")}</td><td>{row.createdAt.toISOString().slice(0, 10)}</td>
      </tr>)}</tbody>
    </table></div> : <p>No inquiries match the current filters.</p>}
    <nav className="card-links" aria-label="Inquiry pages">
      {pageIndex > 1 && <Link className="text-link" href={pagination(pageIndex - 1)}>Previous page</Link>}
      {inquiries.length > limit && <Link className="text-link" href={pagination(pageIndex + 1)}>Next page</Link>}
    </nav>
  </main>;
}
