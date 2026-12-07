# Serendib Trails

A Sri Lanka travel agency application built with Next.js, TypeScript, Tailwind, PostgreSQL and Prisma. Serendib Trails is the working brand. The complete scope and release checklist are in [PROJECT-BRIEF.md](PROJECT-BRIEF.md).

## Reference review

Desktop and mobile homepages were reviewed at 1440 × 950 and 390 × 844. [Jetwing Travels](https://jetwingtravels.com/) uses a full-bleed landscape hero and editorial discovery sections organized by travel style, region and tour. Its navigation compresses to a menu on mobile. [Travel Pearl Sri Lanka](https://travelpearlsrilanka.com/) uses a lighter header, a contained hero, early destination discovery, and tour summaries that surface duration beside the title. Its homepage places an inquiry form below the reviews. The primary Travel Pearl hostname loaded in Chrome. Its www hostname failed TLS verification. The review examined public layouts and form fields without sending inquiries to either agency.

## Local preview

Use Node.js 22.12+ or 24 and a dedicated PostgreSQL database. Copy `.env.example` to `.env`. Set `DATABASE_URL`, a random `AUTH_SECRET`, and `NEXTAUTH_URL` and `NEXT_PUBLIC_SITE_URL` to your local application origin. Set `PREVIEW_CONTENT=true` to enable sample content. Leave `ENABLE_INQUIRY_EMAIL` empty to disable real email sends.

```bash
npm ci
npx prisma migrate deploy
npx prisma db seed
npm run dev
```

Open the URL printed by Next.js. The preview seeds 10 destinations, 5 tours, 8 experiences, a demo testimonial, and licensed photographs. See **Photo credits** in the preview footer. Inquiries submitted locally are saved to your configured database.

## Admin setup

Provision an admin using `ADMIN_NAME`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` supplied securely to the shell, then run `npm run admin:create`. Use a unique password of at least 16 characters. Sign in at `/admin/sign-in`. The provisioning script creates a new user and refuses duplicate email addresses. Keep provisioning credentials outside the repository. After signing in, administrators can create staff or administrator accounts and manage access under **Dashboard users**. Changing a role or deactivating an account invalidates its existing sessions. The session-version migration also requires existing dashboard users to sign in again after deployment.

## Editing the website

In **Website content**, set the brand name and select a brand mark from the media library. The mark sits alongside the brand name in the public header and footer. Public page titles use the brand name by default. Homepage SEO overrides are editable under **SEO management**.

Administrators can create, edit, publish, unpublish, archive, and restore destinations, tours, and experiences. Archive keeps entries available in historical inquiry records. Edit each entry's SEO and social sharing metadata in its editor. Use **SEO management** for the homepage title, description, canonical URL and sharing metadata. Gallery and route items can be reordered before saving. Tour itinerary rows use the format `Title | Description`.

Use **Travel guides** to write articles with an author byline, optional cover image, and optional destination. Separate paragraphs with blank lines and use `## Heading` on its own block for section headings. The URL becomes fixed on first publication. Publishing adds the guide to the public list and production sitemap. Clearing **Published** removes it from public view while keeping the draft.

Once the English guide is saved, use **Guide translations** to edit and publish French or German versions. A translation is public only while both it and the English guide are published. Translations share the original cover, byline and destination, and each has a stable URL linked from the other published versions.

The enquiry link in a translated guide opens the form in that language. Staff can see the language on the inquiry record, and the traveler’s confirmation email uses it when delivery is enabled.

From an inquiry, staff can issue a travel quote, share its private link, and see when the traveler accepts. The approval deadline uses Sri Lanka time. Replacing a pending quote, withdrawing it, or cancelling the inquiry disables the old link. An acceptance records the traveler's decision. Staff confirm the booking separately. Private quote links depend on `AUTH_SECRET`, so rotating it invalidates links already shared.

The private quote and the site's deposit form use the inquiry language. Write the itinerary and price notes in that language when issuing a quote. PayHere controls the language of its hosted checkout.

Accepted quotes with a positive LKR or USD deposit can use [PayHere hosted checkout](https://support.payhere.lk/api-%26-mobile-sdk/checkout-api). It is off by default. Set `PAYHERE_MODE=sandbox`, `PAYHERE_MERCHANT_ID`, `PAYHERE_MERCHANT_SECRET`, and a public HTTPS `NEXT_PUBLIC_SITE_URL` on isolated staging with a separate database. PayHere must reach `/api/payhere/notify` without a sign-in prompt. Test a full [sandbox payment](https://support.payhere.lk/sandbox-and-testing) and check its callback and inquiry record before configuring live merchant credentials. The browser return only opens the quote. A verified callback records the deposit, and staff still confirm the booking. Unresolved attempts block duplicate checkout. Review a stalled attempt, late payment or chargeback against the PayHere dashboard before taking another payment.

For a stalled checkout, find the order under **Travel quotes** and check it in PayHere. Once PayHere confirms there is no completed or pending charge, choose **Release checkout** and record why. This allows a retry without cancelling anything at PayHere. If a released order later reports success, the inquiry shows that the agency needs to review the deposit, and further checkouts are blocked.

Enter both map coordinates in a destination editor to show its pin on the destination and on tours that include it. Tour maps follow the saved stop order. Lines connect adjacent mapped stops as an itinerary overview. Maps load when a visitor opens them and retain the tile provider's attribution. They use [OpenFreeMap Liberty](https://openfreemap.org/quick_start/) by default. To use another provider, set `MAP_STYLE_URL` to a browser-accessible MapLibre style URL and retain its data attribution. Approximate preview pins use the [GeoNames gazetteer](https://www.geonames.org/export/).

Upload JPEG, PNG, and WebP files up to 3 MB under **Gallery** with Cloudinary configured. Add descriptive alt text and record source and license information for third-party photos. Uploaded assets are available in catalog and website image selectors. Removing a gallery entry preserves the asset for pages that still use it.

Approve genuine testimonials before publishing. Demo testimonials display only in preview. Only administrators can manage public content. Administrators and staff can work with customer records and inquiries. Public catalog, gallery, testimonial and website settings reads use a five-minute data cache. Dashboard content edits expire it immediately.

## Checks

```bash
npm run lint
npm run typecheck
npm run build
npm test
npm audit
```

## Provider configuration

Use a dedicated Neon database or branch for each Vercel environment. Supply the pooled connection as `DATABASE_URL` and the direct connection as `DIRECT_URL`. Run `npx prisma migrate deploy` once as a controlled release step before switching traffic to a release that needs the migration. Seed development and preview databases only.

Set `NEXTAUTH_URL` and `NEXT_PUBLIC_SITE_URL` to the canonical HTTPS origin in production and generate a production-specific `AUTH_SECRET`. Auth.js v4 reads `NEXTAUTH_URL`. Set the correct `NEXT_PUBLIC_SITE_URL` before building each environment. Next.js embeds it at build time, and PayHere uses that origin for return and notification URLs. Configure the Cloudinary API credentials in server-only environment variables. Set `HOSTINGER_EMAIL_USER` to the full Hostinger mailbox address, `HOSTINGER_EMAIL_PASSWORD` to its SMTP password, and `CONTACT_EMAIL` to the agency inbox. Enable `ENABLE_INQUIRY_EMAIL=true` after the mailbox is ready. Outbound mail uses `smtp.hostinger.com` with TLS on port 465. Set `HOSTINGER_EMAIL_PORT=587` to use mandatory STARTTLS instead. SMTP acceptance records a message ID, and inbox delivery should be checked separately. Before retrying after a timeout, check the mailbox to avoid duplicate sends. Configure the WhatsApp business number in international format if that channel is available.

Use Vercel's Next.js framework preset and a GitHub-connected repository. Apply checks with production-equivalent environment variables before release. Review the project brief for pending feature and provider verification. The public portfolio demo runs in read-only mode.

### Release verification

1. Import the private GitHub repository in the intended Vercel team, use the Next.js preset, and configure the Production and Preview environment scopes separately. Vercel documents the [Git integration](https://vercel.com/docs/git) and [project environment variables](https://vercel.com/docs/environment-variables).
2. Apply the Neon migration before testing the deployment. Provision an administrator and add approved agency details, legal copy, and published content. Keep preview content out of the production database.
3. Verify the public homepage and catalog, domain and canonical URLs, sitemap, and role-protected admin sign-in on the deployed URL.
4. Submit a controlled test inquiry and verify its database record and both SMTP delivery records and the receiving inboxes. Upload a licensed test image through the dashboard and verify it renders. Confirm the WhatsApp link opens the configured destination if enabled.

### Commercial staging

Set `STAGING_MODE=true` for the staging build and server and use a separate database and HTTPS origin. Staging adds a `noindex` response header, publishes an empty sitemap, and disables live PayHere checkout. Set `PORTFOLIO_DEMO=false` to exercise enquiries and admin access. Leave `PREVIEW_CONTENT` off to review approved content only, or enable it on an isolated preview database to exercise the sample catalog.

Use test-only email recipients and PayHere sandbox credentials. Keep any staging access control in place for human-facing pages and verify that PayHere can reach `/api/payhere/notify`. Check the indexing header and empty sitemap after deployment, then run the enquiry, quote and deposit flow before building production with staging mode off.

Run `npm run check:staging -- https://staging.example.com` from the checkout after deployment. The checker verifies the public pages and canonical origin, the empty staging sitemap, the anonymous dashboard redirect, and the unauthenticated callback. If staging uses HTTP Basic authentication, provide `STAGING_CHECK_BASIC_AUTH` as a local environment secret containing the staging username and password separated by a colon. The callback check always runs without that credential. For other access controls, run with `--callback-only` and verify the pages through a signed-in browser. A passing callback check confirms the app rejects an empty form before any payment processing. The real sandbox payment and email delivery still require a separate test.

For Hostinger staging, create a separate **Web App** with a temporary domain, import this private repository, and select the staging branch, Next.js preset, npm, and Node.js 24. Use the `build:hostinger` package script if the Hostinger builder fails in Turbopack. Set the staging origin and isolated provider variables before building. Apply the database migrations from a trusted checkout connected to the staging database before sending traffic to the application. See [Hostinger's Node.js deployment guide](https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/).

An archive deployment also works when GitHub is awaiting connection. Build from a committed source archive without environment files, dependencies, or build output. Confirm the archive is inaccessible over public HTTP before starting the build. The initial Hostinger preview uses `PORTFOLIO_DEMO=true` with enquiries disabled until the staging PostgreSQL database is connected. Hostinger can serve its own `robots.txt` on the temporary domain. Verify the actual page response headers and empty sitemap on that hostname.

## Portfolio deployment

Set `PORTFOLIO_DEMO=true` to display a non-commercial demo from the checked-in sample catalog without a hosted database. This mode blocks inquiry submissions and dashboard access, hides WhatsApp, and disallows search indexing. Keep this mode enabled on Hobby. The sample catalog can be refreshed from a seeded local database with `npx tsx scripts/export-demo-catalog.ts`.
