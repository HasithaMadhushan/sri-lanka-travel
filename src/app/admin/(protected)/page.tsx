import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { database } from "@/lib/db";

export default async function Dashboard() {
  await requireStaff();
  const db = database();
  const [totalDestinations, totalTours, totalInquiries, pending, inquiries, activity] = await Promise.all([
    db.destination.count({ where: { archivedAt: null } }),
    db.tour.count({ where: { archivedAt: null } }),
    db.inquiry.count(),
    db.inquiry.count({ where: { status: { notIn: ["CONFIRMED", "CANCELLED"] } } }),
    db.inquiry.findMany({ orderBy: { createdAt: "desc" }, take: 10 }),
    db.activityLog.findMany({ orderBy: { createdAt: "desc" }, take: 10, include: { actor: { select: { name: true } } } }),
  ]);
  return (
    <main className="admin-content">
      <h1>Travel dashboard</h1>
      <dl className="admin-definitions admin-summary">
        {[["Destinations", totalDestinations], ["Tours", totalTours], ["Inquiries", totalInquiries], ["Pending inquiries", pending]].map(([label, count]) =>
          <div key={label}><dt>{label}</dt><dd>{count}</dd></div>)}
      </dl>
      <section>
      <h2>Recent inquiries</h2>
      {inquiries.length ? <ul>{inquiries.map((inquiry) => (
        <li key={inquiry.id}><Link className="text-link" href={`/admin/inquiries/${inquiry.id}`}>{inquiry.reference}</Link> · {inquiry.name} · {inquiry.status}</li>
      ))}</ul> : <p>There are no inquiries yet.</p>}
      </section>
      <section>
        <h2>Recent activity</h2>
        {activity.length ? <ul>{activity.map((entry) => <li key={entry.id}>
          {entry.action} · {entry.actor?.name || "System"} · <time dateTime={entry.createdAt.toISOString()}>{entry.createdAt.toISOString().slice(0, 10)}</time>
        </li>)}</ul> : <p>No recent activity.</p>}
      </section>
    </main>
  );
}
