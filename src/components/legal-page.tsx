import Link from "next/link";
import { getSite } from "@/lib/site";

export async function LegalPage({ field, title }: { field: "privacy" | "terms"; title: string }) {
  const site = await getSite();
  return <main>
    <section className="page-intro"><div className="shell"><h1>{title}</h1></div></section>
    <section className="shell section-space detail-copy">
      {site[field] ? <p style={{ whiteSpace: "pre-line" }}>{site[field]}</p>
        : <p>{process.env.PREVIEW_CONTENT === "true" ? "Preview. Agency approval is pending for this page." : "This information is currently unavailable."} <Link href="/contact">Contact our team</Link> with questions.</p>}
    </section>
  </main>;
}
