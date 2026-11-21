import { demoEnabled } from "@/lib/preview";
import type { Metadata } from "next";
import { getCatalog } from "@/lib/catalog";
import { InquiryForm } from "./inquiry-form";
import { sriLankanDate, travelStyles, type InquiryInput } from "@/lib/inquiry-schema";

export const metadata: Metadata = {
  alternates: { canonical: "/contact" },
  title: "Plan a Sri Lanka Trip",
  description: "Share your travel dates and interests to start planning a tailor-made journey through Sri Lanka.",
};

export default async function ContactPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (demoEnabled()) return <main className="shell section-space">
    <h1>Plan your Sri Lanka journey</h1>
    <p className="mt-4">This portfolio demo does not collect contact details or accept travel inquiries.</p>
  </main>;
  const params = await searchParams;
  const value = (key: string) => typeof params[key] === "string" ? params[key].slice(0, 120) : "";
  const travelers = Number(value("travelers"));
  const style = travelStyles.find((option) => option === value("style")) || "Tailor-made";
  const destination = value("destination");
  const selected = destination ? (await getCatalog()).destinations.find(({ slug }) => slug === destination) : undefined;
  const context: Partial<InquiryInput> = {
    preferredPlace: value("place") || selected?.title || "Flexible",
    arrival: value("arrival"), departure: value("departure"),
    adults: Number.isInteger(travelers) && travelers >= 1 && travelers <= 50 ? travelers : 2,
    style, tour: value("tour"), destination: value("destination"), experience: value("experience"),
  };

  return (
    <main className="min-h-dvh bg-[#F7F5EF] px-6 py-20 text-[#252A27]">
      <div className="mx-auto max-w-3xl">
        <h1 className="mb-4 font-serif text-5xl text-[#173D32]">Plan your Sri Lanka journey</h1>
        <p className="mb-8 max-w-xl">Share your dates and interests. We’ll follow up to discuss your route, stays and the experiences you want to include.</p>
        <InquiryForm context={context} today={sriLankanDate()} />
      </div>
    </main>
  );
}
