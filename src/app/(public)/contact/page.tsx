import type { Metadata } from "next";
import Link from "next/link";
import { getCatalog } from "@/lib/catalog";
import { demoEnabled } from "@/lib/preview";
import { InquiryForm } from "./inquiry-form";
import { sriLankanDate, travelStyles, type InquiryInput } from "@/lib/inquiry-schema";

export const metadata: Metadata = {
  alternates: { canonical: "/contact" },
  title: "Plan a Sri Lanka Trip",
  description: "Share your travel dates and interests to start planning a tailor-made journey through Sri Lanka.",
};

export default async function ContactPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const value = (key: string) => typeof params[key] === "string" ? params[key].slice(0, 120) : "";
  const travelers = Number(value("travelers"));
  const style = travelStyles.find((option) => option === value("style")) || "Tailor-made";
  const destinationSlug = value("destination");
  const tourSlug = value("tour");
  const experienceSlug = value("experience");
  const catalog = destinationSlug || tourSlug || experienceSlug ? await getCatalog() : undefined;
  const destination = catalog?.destinations.find(({ slug }) => slug === destinationSlug);
  const tour = catalog?.tours.find(({ slug }) => slug === tourSlug);
  const experience = catalog?.experiences.find(({ slug }) => slug === experienceSlug);
  const selected = [
    { entry: tour, collection: "tours", label: "Tour" },
    { entry: destination, collection: "destinations", label: "Destination" },
    { entry: experience, collection: "experiences", label: "Experience" },
  ];
  const unavailable = Boolean((destinationSlug && !destination) || (tourSlug && !tour) || (experienceSlug && !experience));
  const demo = demoEnabled();
  const context: Partial<InquiryInput> = {
    preferredPlace: value("place") || destination?.title || "Flexible",
    arrival: value("arrival"), departure: value("departure"),
    adults: Number.isInteger(travelers) && travelers >= 1 && travelers <= 50 ? travelers : 2,
    style, tour: tour?.slug || "", destination: destination?.slug || "", experience: experience?.slug || "",
  };

  return (
    <main className="min-h-dvh bg-[#F7F5EF] px-6 py-20 text-[#252A27]">
      <div className="mx-auto max-w-3xl">
        <h1 className="mb-4 font-serif text-5xl text-[#173D32]">Plan your Sri Lanka journey</h1>
        <p className="mb-8 max-w-xl">{demo
          ? "This portfolio demo does not collect contact details or accept travel inquiries."
          : "Share your dates and interests. We’ll follow up to discuss your route, stays and the experiences you want to include."}</p>
        {(selected.some(({ entry }) => entry) || unavailable) && (
          <div className="mb-8 border-l-2 border-l-[var(--gold)] bg-[var(--beige)] px-4 py-3">
            {selected.map(({ entry, collection, label }) => entry && (
              <p className="text-sm" key={collection}>
                <strong>{label}</strong>{" "}
                <Link className="text-link" href={`/${collection}/${entry.slug}`}>{entry.title}</Link>
                {entry.sample && <span> (sample)</span>}
              </p>
            ))}
            {unavailable && <p className="text-sm">A selection in this link is no longer available.{!demo && " You can still request a custom trip below."}</p>}
          </div>
        )}
        {!demo && <InquiryForm context={context} today={sriLankanDate()} />}
      </div>
    </main>
  );
}
