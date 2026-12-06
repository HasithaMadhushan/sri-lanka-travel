import { requireStaff } from "@/lib/auth";
import { database } from "@/lib/db";
import { getSite } from "@/lib/site";
import { saveWebsite } from "./actions";

export default async function Settings({ searchParams }: { searchParams: Promise<{ result?: string }> }) {
  await requireStaff(true);
  const [{ result }, site, media] = await Promise.all([
    searchParams, getSite(), database().media.findMany({ orderBy: { createdAt: "desc" }, select: { id: true, alt: true, url: true } }),
  ]);
  const activeImage = media.find(({ url }) => url === site.heroImage?.url);
  const activeMark = media.find(({ url }) => url === site.brandMark?.url);
  return <main className="admin-content">
    <h1>Website content</h1>
    {result === "saved" && <p role="status">Website settings published.</p>}
    {result === "invalid" && <p role="alert">Check the required fields, selected images, contact details and social links.</p>}
    <form className="admin-editor" action={saveWebsite}>
      <section>
        <h2>Brand and homepage</h2>
        <label>Brand name<input name="brand" required maxLength={80} defaultValue={site.brand} /></label>
        <label>Brand mark<select name="brandMark" defaultValue={activeMark?.id || ""}>
          <option value="">Default compass</option>
          {media.map(({ id, alt }) => <option key={id} value={id}>{alt}</option>)}
        </select></label>
        <label>Hero headline<input name="heroTitle" required maxLength={120} defaultValue={site.heroTitle} /></label>
        <label>Hero text<textarea name="heroCopy" required maxLength={320} defaultValue={site.heroCopy} /></label>
        <label>Hero image<select name="heroImage" defaultValue={activeImage?.id || ""}>
          <option value="">No image selected</option>
          {media.map(({ id, alt }) => <option key={id} value={id}>{alt}</option>)}
        </select></label>
        {site.heroImage && !activeImage && <label><input type="checkbox" name="keepHero" value="yes" defaultChecked /> Keep current hero image</label>}
        <label>About text<textarea name="about" required rows={5} maxLength={6000} defaultValue={site.about} /></label>
        <label>Footer text<textarea name="footer" required maxLength={350} defaultValue={site.footer} /></label>
        <label>Closing headline<input name="ctaTitle" required maxLength={120} defaultValue={site.ctaTitle} /></label>
        <label>Closing text<textarea name="ctaCopy" required maxLength={350} defaultValue={site.ctaCopy} /></label>
      </section>
      <section>
        <h2>Contact and social links</h2>
        <label>Public email address<input type="email" name="email" defaultValue={site.email} /></label>
        <label>Telephone<input type="tel" name="phone" defaultValue={site.phone} /></label>
        <label>WhatsApp number with country code<input type="tel" name="whatsapp" defaultValue={site.whatsapp} /></label>
        <label>Social links, one Label | URL per line<textarea name="social" rows={4} defaultValue={site.social.map(({ label, url }) => `${label} | ${url}`).join("\n")} /></label>
      </section>
      <section>
        <h2>Approved policies</h2>
        <label>Privacy policy<textarea name="privacy" rows={8} maxLength={18000} defaultValue={site.privacy} /></label>
        <label>Terms and conditions<textarea name="terms" rows={8} maxLength={18000} defaultValue={site.terms} /></label>
      </section>
      <button className="button-solid">Publish website settings</button>
    </form>
  </main>;
}
