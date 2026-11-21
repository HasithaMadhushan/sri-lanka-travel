import { LegalPage } from "@/components/legal-page";
import { getSite } from "@/lib/site";

export async function generateMetadata() {
  const site = await getSite();
  return {
    title: "Privacy Policy",
    description: "Privacy Policy for the Sri Lanka travel website.",
    alternates: { canonical: "/privacy" },
    robots: site.privacy ? undefined : { index: false, follow: false },
  };
}

export default function Page() {
  return <LegalPage field="privacy" title="Privacy Policy" />;
}
