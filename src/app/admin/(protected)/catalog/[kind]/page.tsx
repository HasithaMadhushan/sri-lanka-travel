import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { database } from "@/lib/db";
import { isKind, names } from "../kinds";

type Props = { params: Promise<{ kind: string }>; searchParams: Promise<{ q?: string; page?: string }> };

export default async function CatalogAdmin({ params, searchParams }: Props) {
  await requireStaff(true);
  const [{ kind }, query] = await Promise.all([params, searchParams]);
  if (!isKind(kind)) notFound();
  const q = typeof query.q === "string" ? query.q.trim().slice(0, 120) : "";
  const page = z.coerce.number().int().min(1).max(1000).catch(1).parse(query.page);
  const limit = 30;
  const options = {
    where: q ? { title: { contains: q, mode: "insensitive" as const } } : {},
    select: { id: true, title: true, slug: true, published: true, sample: true, archivedAt: true },
    orderBy: [{ title: "asc" as const }, { id: "asc" as const }], skip: (page - 1) * limit, take: limit + 1,
  };
  const db = database();
  const items = kind === "destinations" ? await db.destination.findMany(options)
    : kind === "tours" ? await db.tour.findMany(options) : await db.experience.findMany(options);
  const path = `/admin/catalog/${kind}`;
  const nextPage = (index: number) => `${path}?${new URLSearchParams({ q, page: String(index) })}`;
  return <main className="admin-content">
    <h1>{names[kind]}s</h1>
    <Link className="text-link" href={`${path}/new`}>Create {names[kind].toLowerCase()}</Link>
    <form className="filter-bar" method="get"><label>Search<input name="q" defaultValue={q} /></label><button className="button-solid">Search</button></form>
    {items.length ? <div className="admin-table"><table>
      <thead><tr><th scope="col">Title</th><th scope="col">Slug</th><th scope="col">Visibility</th></tr></thead>
      <tbody>{items.slice(0, limit).map((item) => <tr key={item.id}>
        <td><Link className="text-link" href={`${path}/${item.id}`}>{item.title}</Link></td>
        <td>{item.slug}</td><td>{item.archivedAt ? "Archived" : item.published ? "Published" : "Draft"}{item.sample ? " · Sample" : ""}</td>
      </tr>)}</tbody>
    </table></div> : <p>No matching entries.</p>}
    <nav aria-label="Catalog pages" className="card-links">
      {page > 1 && <Link href={nextPage(page - 1)}>Previous page</Link>}
      {items.length > limit && <Link href={nextPage(page + 1)}>Next page</Link>}
    </nav>
  </main>;
}
