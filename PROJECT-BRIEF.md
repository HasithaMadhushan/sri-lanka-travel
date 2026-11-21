# Master Project Prompt — Premium Sri Lankan Travel Website

## Start Here — First Actions in Order

- [ ] Identify the intended project directory. Check Git status, repository instructions, existing architecture, dependencies, and environment variable names without printing secret values. If no project exists, use a dedicated project directory. Preserve unrelated files.
- [ ] Open both reference sites. Review desktop and mobile navigation, homepage, listings, detail pages, galleries, testimonials, inquiry flow, and footer. Record what was accessible and what was verified. Continue from the brief if a reference is unavailable.
- [ ] Inventory launch inputs. Identify the approved brand, logo, business contacts, domain, legal copy, genuine testimonials, pricing, licensed images, and access to GitHub, Vercel, Neon, Cloudinary, and Resend. Use configurable preview content so missing launch inputs do not block local development.
- [ ] Map the routes, reusable components, content relationships, admin permissions, and public-to-admin inquiry flow. Define draft and published states, image ownership, retry behavior, and search indexing rules before building.
- [ ] Verify compatible current stable dependencies using official documentation. Set up the application, lockfile, environment template, migration workflow, and development seed.
- [ ] Build one complete vertical flow early. Open a sample tour, submit an inquiry, save it to PostgreSQL, then view it in the protected admin area. Continue through every page and feature below.
- [ ] Run the release checks and deploy when provider access and production inputs are available.

## 1. Objective and References

Act as the senior full-stack developer, UI/UX designer, software architect, and SEO specialist. Deliver an original, responsive travel agency application that attracts international travelers and converts qualified trip inquiries. Support curated and customized trips now and leave room for a future reservation or payment integration.

Study [Jetwing Travels](https://jetwingtravels.com/) for luxury positioning, editorial presentation, and trip discovery. Study [Travel Pearl Sri Lanka](https://travelpearlsrilanka.com/) for destination and package presentation. Examine layout, navigation, hero, typography, color, galleries, about sections, testimonials, inquiry steps, footer, and responsiveness where accessible. Create original branding, layout, and copy.

## 2. Stack and Architecture

Use Next.js App Router, React, TypeScript, Tailwind CSS, shadcn/ui, Lucide React, and Framer Motion for selective animation. Use Server Components for public content by default, Route Handlers for appropriate endpoints, and Server Actions where useful. Use Zod on the server and React Hook Form with Zod for inquiry forms.

Use Neon PostgreSQL with Prisma, Auth.js with server-side role checks, Cloudinary for images, Next.js Image for responsive rendering, and Resend for email. Target GitHub-connected Vercel deployment. Use current stable, mutually compatible versions and official documentation. Commit the lockfile. Keep the code modular and avoid unnecessary dependencies or separate services.

## 3. Visual Direction

Use deep forest green `#173D32`, dark green `#102C25`, warm ivory `#F7F5EF`, soft beige `#EAE4D8`, champagne gold `#C5A46D`, charcoal `#252A27`, and muted gray `#777D78`. Validate foreground and background contrast, including secondary text. Use Playfair Display for headings and Inter or Manrope for body copy.

Use large Sri Lankan photographs, generous whitespace, restrained corner rounding, subtle image overlays, clear typography, consistent buttons, and restrained motion that respects reduced-motion preferences. Design dedicated mobile navigation, image crops, grids, forms, and admin table behavior. Keep keyboard focus visible.

## 4. Public Routes

| Page | Route |
|---|---|
| Home | `/` |
| About Us | `/about` |
| Destinations and details | `/destinations`, `/destinations/[slug]` |
| Tour packages and details | `/tours`, `/tours/[slug]` |
| Travel experiences and details | `/experiences`, `/experiences/[slug]` |
| Gallery | `/gallery` |
| Contact and full inquiry form | `/contact` |
| Privacy Policy | `/privacy` |
| Terms and Conditions | `/terms` |

Use a shared public layout, breadcrumbs on relevant detail pages, and links between related content.

## 5. Homepage

1. **Header.** Include the logo, Home, About, Destinations, Tour Packages, Experiences, Gallery, Contact, and a Book Your Trip CTA. Use a sticky header that can start transparent over the hero and becomes legible as the visitor scrolls. Provide a keyboard-accessible mobile menu.
2. **Hero.** Use a full-width Sri Lankan landscape or beach photo with a readable overlay. Suggested headline is “Discover the Extraordinary Beauty of Sri Lanka.” Support it with concise copy on beaches, ancient cities, mountains, and wildlife. Link Explore Sri Lanka to discovery content and Plan Your Journey to the inquiry flow. An image slider is optional.
3. **Trip planner.** Ask for destination, arrival, departure, traveler count, and travel style. On Plan My Trip, validate the fields and open the full inquiry form with those choices editable and prefilled. Create a record only after the full inquiry is submitted.
4. **Introduction.** Use the suggested heading “Experience Sri Lanka Beyond Expectations,” a short editable introduction, supporting photography, and an About link.
5. **Popular destinations.** Feature Sigiriya, Ella, Kandy, Galle, Mirissa, Yala, Nuwara Eliya, Bentota, Trincomalee, and Anuradhapura. Include a distinct image, name, location, description, and detail link for each.
6. **Featured tours.** Seed preview itineraries for 5 Days Sri Lanka Highlights, 8 Days Classic Sri Lanka Tour, 10 Days Cultural & Wildlife Experience, 12 Days Island Discovery, and 14 Days Luxury Sri Lanka Journey. Show cover, title, duration, destinations, description, approved starting price where available, View Details, and Book This Tour.
7. **Experiences.** Feature Beach Holidays, Wildlife Safaris, Cultural Experiences, Adventure and Hiking, Luxury Escapes, Tea Plantation Experiences, Honeymoon Experiences, and Authentic Local Experiences.
8. **Why Choose Us.** Use icons and concise editable copy for approved differentiators. Potential topics include personalized planning, local guides, private transport, handpicked stays, travel assistance, and local experiences. Publish factual company claims only after verification.
9. **Gallery.** Showcase beaches, mountains, wildlife, ancient architecture, cultural experiences, and hospitality. Use a responsive grid and keyboard-accessible lightbox with close and focus-return behavior.
10. **Testimonials.** Support name, country, rating, review, and optional photo. Clearly label demo reviews in preview. Show only approved genuine testimonials in production and hide the section when empty.
11. **Final CTA.** Use “Your Sri Lankan Adventure Starts Here” or approved equivalent, travel photography, and working Plan Your Journey and Contact Our Travel Experts links.
12. **Footer.** Include logo, editable introduction, quick links, destinations, tours, contact details, configured social links, legal links, and copyright. Hide unconfigured channels. Enable newsletter signup only with consent recording and unsubscribe handling.

## 6. Destinations, Tours, Experiences, and Gallery

- **Destinations.** Search and filter by category. Cards show imagery, description, location, and an Explore link. Detail pages include hero, introduction, destination overview, things to do, attractions, verified best-time guidance, travel tips, related tours, gallery, and a contextual inquiry CTA. Record authoritative sources for seasonal guidance.
- **Tours.** Search, filter by duration, travel category, and destination, and provide useful sorting. Detail pages include hero, duration, destinations, overview, ordered day-by-day itinerary, inclusions, exclusions, optional accommodation, gallery, optional approved starting price and currency, contextual inquiry form or link, and related tours. Manage package information through admin.
- **Experiences.** Create a unique page for all eight homepage categories. Include distinctive photography, description, highlights, related destinations, related packages, and a contextual inquiry CTA.
- **Gallery.** Provide category browsing, captions, alt text, responsive images, and accessible lightbox navigation.

## 7. Inquiry and Contact Flow

Collect full name, email, phone, country, preferred destination, arrival and departure dates, adult and child counts, preferred travel style, optional budget, and additional message. Carry applicable tour, destination, or experience context into the form and store it with the inquiry. Keep trip planner traveler totals editable and let the visitor specify the adult/child split.

Validate on both client and server. Require at least one adult, nonnegative child count, valid dates, arrival no earlier than the current date in Sri Lanka, and departure later than arrival. Show accessible field errors and meaningful submission feedback.

Use database-backed rate limiting and idempotency across Vercel instances, plus a honeypot. Persist the inquiry and enqueue or record both email deliveries transactionally. Generate a unique public reference. A retry of the same submission returns the original reference. Retain saved inquiries if email delivery fails and provide an authorized retry path for each failed delivery without recreating the inquiry. Keep personal information out of application logs. Confirm receipt in the UI and customer email and explain that agency follow-up comes next.

Start inquiries at New. Support New, Contacted, In Progress, Quoted, Confirmed, and Cancelled. Confirmed is a staff-recorded outcome after follow-up. Keep payment processing and instant reservations outside this release.

Display a floating WhatsApp link on public pages when a valid number is configured. Open WhatsApp on mobile or desktop with a prefilled message. Use environment or admin configuration. Hide the link when the number is absent.

## 8. Admin Dashboard

Use a responsive SaaS layout with sidebar navigation, summary cards, accessible tables, search, filters, destructive-action confirmation, and clear success or failure feedback. Protect admin routes, server actions, and API endpoints with authorization checks. Disable public registration. Provision the first administrator through a documented secure process.

| Area | Required behavior |
|---|---|
| Overview | Destination, tour, inquiry, and pending totals, recent inquiries, and activity. Define pending as open before Confirmed or Cancelled. |
| Destinations | Create, edit, archive/delete, upload and order photos, edit descriptions and metadata, publish/unpublish. |
| Tours | Create, edit, archive/delete, link destinations, manage duration and categories, upload cover and gallery images, order itinerary days, manage inclusions, exclusions, accommodation, optional price and currency, publish/unpublish. |
| Experiences | Manage content, hero, highlights, related destinations and tours, SEO, and publication. |
| Gallery | Upload, categorize, caption, edit alt text, feature, and remove images. |
| Inquiries | Search, filter by status, open individual details, update status, add notes, track timestamped history and actor, review email delivery and retry failures. |
| Customers | Search contacts created from accepted inquiries, edit contact records, and see linked inquiry history. Match by normalized email and preserve each inquiry’s submitted contact snapshot. |
| Testimonials | Create, edit, approve, and publish/unpublish. Require genuine approved content for production display. |
| Website content | Edit hero copy and images, About, contact and social details, footer, legal copy, and CTAs. |
| SEO | Edit title, description, optional canonical override, Open Graph image, and social metadata. |
| Profile and settings | Manage the signed-in user's profile and supported account-security settings. Restricted role and user management for administrators. |

Start with `ADMIN` for all management areas and `STAFF` for inquiries and customers. Restrict other operations server-side. Keep historical data when content is archived. Invalidate affected public pages on publish and unpublish. Exclude drafts and archived content from public detail pages, listings, relations, and sitemap.

## 9. Data Model and Media

Model users and roles, destinations and destination images, tours and tour-destination relations, itinerary days, inclusions and exclusions, experiences and related content, gallery images, customers, inquiries and inquiry notes/status events, email delivery, rate limits/idempotency, testimonials, site settings, newsletter subscribers where enabled, and activity logs. Use appropriate types, foreign keys, unique constraints, searchable indexes, timestamps, and soft deletion where history matters. Create migrations and clearly identified sample seed data for development and preview.

Authorize Cloudinary uploads on the server. Restrict allowed image formats and sizes and verify upload results. Store asset identifiers, dimensions, alt text, captions, and source/rights information as appropriate. Use properly licensed and verified Sri Lankan photography. Record source, license, and required attribution for third-party assets. Use responsive Cloudinary transformations and automatic format optimization with Next.js Image. Avoid temporary image URLs and provide meaningful fallback behavior.

## 10. SEO, Performance, and Security

- Render public content on the server with appropriate caching and revalidation. Supply unique titles and descriptions, absolute canonical URLs, Open Graph and Twitter cards, sitemap, robots.txt, semantic HTML, descriptive alt text, and internal links. Exclude admin, preview, and sample content from indexing.
- Use TravelAgency, TouristDestination, and BreadcrumbList structured data where applicable. Use Product or Offer only when the content and approved commercial terms qualify. Keep ratings and availability out of structured data unless supported by real evidence.
- Optimize critical imagery and fonts, lazy-load below-the-fold images, set responsive image sizes, limit unnecessary client JavaScript, and check Core Web Vitals where measurable.
- Secure authentication and sessions. Enforce server-side permissions, validate inputs and uploads, protect secrets, and handle provider failures safely. Never commit credentials or log personal inquiry details or secrets.
- Label preview legal copy and require business approval before publishing official policies. Use only approved business details, prices, claims, and testimonials in production. Keep optional features hidden when unconfigured.

## 11. Environment and Deployment

Create a GitHub-ready repository and a README covering setup, schema generation, migrations, optional preview seed, admin provisioning, Cloudinary setup, Resend verified sending domain, and Vercel deployment. Confirm Prisma connection configuration against the installed version and document pooled app connections and direct migration connections where applicable.

Include blank entries in `.env.example`:

```dotenv
DATABASE_URL=
DIRECT_URL=
AUTH_SECRET=
AUTH_URL=
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
RESEND_API_KEY=
RESEND_FROM_EMAIL=
CONTACT_EMAIL=
NEXT_PUBLIC_SITE_URL=
NEXT_PUBLIC_WHATSAPP_NUMBER=
```

Use Vercel environment scopes for production and preview. Keep databases and sample content isolated. Live email should stay disabled in preview unless explicitly configured. Document any extra variables actually required. If storage is unavailable, show an inquiry submission error and avoid issuing a success reference.

Use a controlled production migration step with `prisma migrate deploy`. Avoid destructive production resets and production sample seeding. Connect the GitHub repository to Vercel, configure automatic deployments and providers, and deploy once production access and configuration are available. Verify production routes and integrations before reporting success. Identify missing access or credentials and the checks they block.

## 12. Acceptance Checks and Handoff

- Verify all public pages and dynamic details, working CTAs and internal links, desktop and mobile navigation, filtering and sorting, itinerary rendering, gallery interaction, responsive behavior, keyboard access, and no browser console errors.
- Verify invalid and valid inquiry submissions, persisted reference, duplicate retries, rate limits, tour context, both email paths and failed-delivery retry. Check configured WhatsApp behavior.
- Verify admin sign-in, anonymous denial, role enforcement, CRUD and image upload, publication and unpublication, SEO updates, linked customers, inquiry statuses, notes, and history.
- Verify canonical URLs, social metadata, structured data, sitemap exclusions, robots rules, published content, approved launch copy, and no exposed secrets.
- Run lint, type-check, automated tests, and the production build. Fix critical failures and report the commands and results. Identify checks requiring provider access and report actual production verification only when performed.
- Deliver the working application, source, migrations, development seed, environment template, setup and deployment documentation, and verified deployment URL when available.
