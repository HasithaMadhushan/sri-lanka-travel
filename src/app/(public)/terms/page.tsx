import { LegalPage } from "@/components/legal-page";
import { getSite } from "@/lib/site";

export async function generateMetadata() {
  const site = await getSite();
  return {
    title: "Terms and Conditions",
    description: "Terms and Conditions for the Sri Lanka travel website.",
    alternates: { canonical: "/terms" },
    robots: site.terms ? undefined : { index: false, follow: false },
  };
}

export default function Page() {
  return <LegalPage field="terms" title="Terms and Conditions" />;
}
