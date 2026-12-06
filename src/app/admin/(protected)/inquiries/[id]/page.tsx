import Link from "next/link";
import { notFound } from "next/navigation";
import { InquiryStatus } from "@/generated/prisma/enums";
import { requireStaff } from "@/lib/auth";
import { database } from "@/lib/db";
import { guideLanguageNames } from "@/lib/guide-languages";
import { inquiryLanguage } from "@/lib/inquiry-copy";
import { retryDelivery, updateInquiry } from "../actions";
import { QuotePanel } from "./quote-panel";

export default async function InquiryDetail({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ quote?: string }>;
}) {
  await requireStaff();
  const [{ id }, { quote }] = await Promise.all([params, searchParams]);
  const inquiry = await database().inquiry.findUnique({
    where: { id }, include: {
      destination: { select: { title: true } }, tour: { select: { title: true } }, experience: { select: { title: true } },
      notes: { orderBy: { createdAt: "desc" }, include: { actor: { select: { name: true } } } },
      deliveries: { orderBy: { kind: "asc" } },
      quotes: { orderBy: { createdAt: "desc" }, include: { deposits: { orderBy: { createdAt: "desc" } } } },
    },
  });
  if (!inquiry) notFound();
  const date = (value: Date) => value.toISOString().slice(0, 10);
  const values = {
    Traveler: inquiry.name, Email: inquiry.email, Telephone: inquiry.phone, Country: inquiry.country,
    "Inquiry language": guideLanguageNames[inquiryLanguage(inquiry.language)],
    Destination: inquiry.destination?.title || inquiry.preferredPlace, Tour: inquiry.tour?.title, Experience: inquiry.experience?.title,
    Dates: `${date(inquiry.arrival)} to ${date(inquiry.departure)}`, Travelers: `${inquiry.adults} adults, ${inquiry.children} children`,
    "Travel style": inquiry.style, Budget: inquiry.budget, Message: inquiry.message,
  };

  return <main className="admin-content">
    <Link className="text-link" href="/admin/inquiries">All inquiries</Link>
    <h1>{inquiry.reference}</h1>
    <Link className="text-link" href={`/admin/customers/${inquiry.customerId}`}>View customer record</Link>
    <dl className="admin-definitions">{Object.entries(values).filter(([, value]) => value).map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>
    <section>
      <h2>Status and notes</h2>
      <form action={updateInquiry} className="filter-bar">
        <input type="hidden" name="id" value={id} />
        <label>Status<select name="status" defaultValue={inquiry.status}>{Object.values(InquiryStatus).map((value) => <option key={value} value={value}>{value.replaceAll("_", " ")}</option>)}</select></label>
        <label>Internal note<textarea name="note" rows={3} maxLength={3000} /></label>
        <button className="button-solid">Save update</button>
      </form>
      {inquiry.notes.length ? <ul>{inquiry.notes.map((note) => <li key={note.id}>
        <strong>{note.actor.name}</strong> · <time dateTime={note.createdAt.toISOString()}>{date(note.createdAt)}</time>
        {note.toStatus && <p>{note.fromStatus?.replaceAll("_", " ")} → {note.toStatus.replaceAll("_", " ")}</p>}
        {note.text && <p>{note.text}</p>}
      </li>)}</ul> : <p>No activity recorded for this inquiry.</p>}
    </section>
    <QuotePanel inquiryId={id} status={inquiry.status} quotes={inquiry.quotes} result={quote} />
    <section>
      <h2>Email delivery</h2>
      <ul>{inquiry.deliveries.map((item) => <li key={item.id}>
        {item.kind}: {item.status} · {item.attempts} attempts
        {["PENDING", "FAILED", "SENDING"].includes(item.status) && <form className="inline-block ml-3" action={retryDelivery}>
          <input type="hidden" name="id" value={id} /><input type="hidden" name="deliveryId" value={item.id} />
          <button className="text-link">Retry</button>
        </form>}
      </li>)}</ul>
    </section>
  </main>;
}
