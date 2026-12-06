import type { Metadata } from "next";
import Link from "next/link";
import { getCatalog } from "@/lib/catalog";
import { demoEnabled } from "@/lib/preview";
import { InquiryForm } from "./inquiry-form";
import { guideLanguageNames, guideTranslationLanguages, type GuideLanguage } from "@/lib/guide-languages";
import { inquiryCopy, inquiryLanguage } from "@/lib/inquiry-copy";
import { sriLankanDate, travelStyles, type InquiryInput } from "@/lib/inquiry-schema";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const languages: GuideLanguage[] = ["en", ...guideTranslationLanguages];
const contextKeys = ["destination", "tour", "experience", "place", "arrival", "departure", "travelers", "style"];

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { lang } = await searchParams;
  const language = inquiryLanguage(typeof lang === "string" ? lang : undefined);
  const copy = inquiryCopy[language];
  return {
    alternates: { canonical: "/contact" },
    title: language === "en" ? "Plan a Sri Lanka Trip" : copy.heading,
    description: language === "en" ? "Share your travel dates and interests to start planning a tailor-made journey through Sri Lanka." : copy.intro,
  };
}

export default async function ContactPage({ searchParams }: Props) {
  const params = await searchParams;
  const value = (key: string) => typeof params[key] === "string" ? params[key].slice(0, 120) : "";
  const language = inquiryLanguage(value("lang"));
  const copy = inquiryCopy[language];
  const languageLinks = languages.map((code) => {
    const query = new URLSearchParams();
    for (const key of contextKeys) {
      const param = value(key);
      if (param) query.set(key, param);
    }
    if (code !== "en") query.set("lang", code);
    return { code, href: query.size ? `/contact?${query}` : "/contact" };
  });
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
    { entry: tour, collection: "tours" },
    { entry: destination, collection: "destinations" },
    { entry: experience, collection: "experiences" },
  ] as const;
  const unavailable = Boolean((destinationSlug && !destination) || (tourSlug && !tour) || (experienceSlug && !experience));
  const demo = demoEnabled();
  const context: Partial<InquiryInput> = {
    preferredPlace: value("place") || destination?.title || copy.flexible,
    arrival: value("arrival"), departure: value("departure"),
    adults: Number.isInteger(travelers) && travelers >= 1 && travelers <= 50 ? travelers : 2,
    style, tour: tour?.slug || "", destination: destination?.slug || "", experience: experience?.slug || "",
  };

  return (
    <main lang={language} className="min-h-dvh bg-[#F7F5EF] px-6 py-20 text-[#252A27]">
      <div className="mx-auto max-w-3xl">
        <h1 className="mb-4 font-serif text-5xl text-[#173D32]">{copy.heading}</h1>
        <p className="mb-8 max-w-xl">{demo ? copy.demo : copy.intro}</p>
        <nav aria-label={copy.languageLabel} className="mb-6 flex flex-wrap gap-x-4 gap-y-2">
          {languageLinks.map(({ code, href }) => (
            <Link key={code} className="text-link" href={href} lang={code} hrefLang={code}
              aria-current={language === code ? "page" : undefined}>{guideLanguageNames[code]}</Link>
          ))}
        </nav>
        {(selected.some(({ entry }) => entry) || unavailable) && (
          <div className="mb-8 border-l-2 border-l-[var(--gold)] bg-[var(--beige)] px-4 py-3">
            {selected.map(({ entry, collection }) => entry && (
              <p className="text-sm" key={collection}>
                <strong>{copy.selection[collection]}</strong>{" "}
                <Link className="text-link" href={`/${collection}/${entry.slug}`} lang="en">{entry.title}</Link>
                {entry.sample && <span> {copy.sample}</span>}
              </p>
            ))}
            {unavailable && <p className="text-sm">{copy.unavailable}{!demo && ` ${copy.custom}`}</p>}
          </div>
        )}
        {!demo && <InquiryForm key={language} context={context} today={sriLankanDate()} language={language} />}
      </div>
    </main>
  );
}
