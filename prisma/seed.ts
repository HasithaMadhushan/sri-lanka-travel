import "dotenv/config";
import { database } from "../src/lib/db";
import previewMedia from "../src/lib/preview-media.json";

const seasonSource = "https://www.srilanka.travel/weather-in-sri-lanka";
const southSeason = "Sri Lanka Tourism identifies December to February as peak season on the south and west coasts.";
const eastSeason = "Sri Lanka Tourism identifies May to September as a generally drier period on the east coast.";
const cultureSeason = "March and April are suitable for inland cultural tours. Plan outdoor visits early, with afternoon thunderstorms possible.";
const hillSeason = "Use the forecast to choose your hiking day. The island's October to November inter-monsoon can bring short, intense rain.";
const destinations = [
  { slug: "sigiriya", title: "Sigiriya", category: "Heritage", location: "Central Province", summary: "A rock citadel rising above forest and formal water gardens.", description: "The approach to Lion Rock crosses laid-out gardens before the steps climb past the lion paws to the former palace platform. Stay nearby for an early start and time in the surrounding countryside.", thingsToDo: ["Climb Lion Rock", "Explore the water gardens"], attractions: ["Sigiriya archaeological complex", "Pidurangala Rock"], bestTime: cultureSeason, tips: ["Start early to avoid the heat", "Carry water and wear shoes with grip"] },
  { slug: "ella", title: "Ella", category: "Hill Country", location: "Uva Province", summary: "Tea slopes, railway arches and footpaths through the hills.", description: "Ella is a hill town with short walks and broader views over the southern slopes. Build time into the journey for the railway and for walks around the tea country.", thingsToDo: ["Walk Little Adam’s Peak", "Visit the Nine Arch Bridge viewpoint"], attractions: ["Nine Arch Bridge", "Ravana Falls"], bestTime: hillSeason, tips: ["Keep clear of railway tracks", "Bring a light rain layer"] },
  { slug: "kandy", title: "Kandy", category: "Heritage", location: "Central Province", summary: "A lakeside city with a temple at the heart of its old kingdom.", description: "Walk around Kandy Lake and spend time at the Temple of the Sacred Tooth Relic, then leave the city centre for the botanical gardens at Peradeniya.", thingsToDo: ["Walk around Kandy Lake", "Visit the botanical gardens"], attractions: ["Temple of the Sacred Tooth Relic", "Royal Botanic Gardens, Peradeniya"], bestTime: hillSeason, tips: ["Cover shoulders and knees at the temple", "Allow time for city traffic"] },
  { slug: "galle", title: "Galle", category: "Heritage", location: "Southern Province", summary: "Ocean-facing ramparts, narrow lanes and courtyard cafes.", description: "Galle Fort is best explored on foot, from its surviving streets and historic buildings to the lighthouse and ramparts. The evening light is a good excuse to linger by the water.", thingsToDo: ["Walk the fort ramparts", "Browse independent shops in the old town"], attractions: ["Galle Fort", "Galle Lighthouse"], bestTime: southSeason, tips: ["Carry water for exposed sections of the ramparts"] },
  { slug: "mirissa", title: "Mirissa", category: "Coast", location: "Southern Province", summary: "A curved beach with coconut palms and an open Indian Ocean horizon.", description: "Spend an unhurried morning on the coast or visit nearby Weligama for a change of scenery. Offshore wildlife trips depend on weather and local sea conditions.", thingsToDo: ["Walk the bay", "Visit Weligama"], attractions: ["Mirissa Beach", "Coconut Tree Hill"], bestTime: southSeason, tips: ["Check local swimming conditions", "Choose responsible wildlife operators"] },
  { slug: "yala", title: "Yala", category: "Wildlife", location: "Southern and Uva Provinces", summary: "Scrub forest, lagoons and open tracks on the island's southeast.", description: "Explore Yala on a jeep safari with time to watch the landscape and birdlife. Leopard and elephant sightings are possible and depend on where the animals move.", thingsToDo: ["Take a guided jeep safari", "Watch for waterbirds near wetlands"], attractions: ["Yala National Park", "Yala wetlands"], bestTime: "Sri Lanka Tourism highlights the October to November inter-monsoon for dry-zone wildlife safaris. Confirm local conditions and park access before traveling.", tips: ["Check park opening and permit arrangements", "Keep voices low near animals"] },
  { slug: "nuwara-eliya", title: "Nuwara Eliya", category: "Hill Country", location: "Central Province", summary: "Cool highland air, tea-growing estates and a lakeside town.", description: "Use Nuwara Eliya as a base for a tea estate visit and a day in the highlands. The temperature can drop noticeably after sunset.", thingsToDo: ["Visit a tea estate", "Walk around Gregory Lake"], attractions: ["Gregory Lake", "Horton Plains National Park"], bestTime: hillSeason, tips: ["Pack an extra layer", "Start plateau walks early when the forecast allows"] },
  { slug: "bentota", title: "Bentota", category: "Coast", location: "Southern Province", summary: "A broad beach and a quiet river landscape on the southwest coast.", description: "Alternate beach time with a river outing and a visit to one of the gardens inland. Leave an open afternoon to enjoy the coast at your own pace.", thingsToDo: ["Take a river outing", "Spend an afternoon by the beach"], attractions: ["Bentota Beach", "Lunuganga"], bestTime: southSeason, tips: ["Check garden visiting hours", "Follow local sea safety guidance"] },
  { slug: "trincomalee", title: "Trincomalee", category: "Coast", location: "Eastern Province", summary: "A natural harbour, a cliffside temple and east-coast beaches.", description: "Travel between the harbour town and the beaches to its north, with time at Koneswaram Temple and nearby Nilaveli. Boat trips depend on sea and weather conditions.", thingsToDo: ["Visit Koneswaram Temple", "Spend time in Nilaveli"], attractions: ["Fort Frederick", "Pigeon Island National Park"], bestTime: eastSeason, tips: ["Check marine park access in advance", "Dress respectfully for temple visits"] },
  { slug: "anuradhapura", title: "Anuradhapura", category: "Heritage", location: "North Central Province", summary: "Ancient stupas and living Buddhist sites spread across an old capital.", description: "Give yourself time to explore this extensive archaeological landscape. Its sacred sites remain places of worship and are best visited with attention to local customs.", thingsToDo: ["Explore the sacred city by bicycle", "Visit the stupas and reservoirs"], attractions: ["Sri Maha Bodhi", "Ruwanwelisaya"], bestTime: cultureSeason, tips: ["Cover knees and shoulders", "Carry socks for hot stone surfaces where footwear is removed"] },
];

const experiences = [
  ["beach-holidays", "Beach Holidays", "Make time for a slower stretch of coast, with room for river outings and seaside walks.", ["Choose a coast for your travel dates", "Spend time in small beach towns"], ["mirissa", "bentota", "trincomalee"]],
  ["wildlife-safaris", "Wildlife Safaris", "Follow the island's wildlife through scrubland, wetlands and forest edges.", ["Take a guided drive", "Watch waterbirds and larger wildlife"], ["yala"]],
  ["cultural-experiences", "Cultural Experiences", "Explore ancient capitals, sacred sites and layered port-town history.", ["Visit an ancient rock fortress", "Walk through living heritage sites"], ["sigiriya", "kandy", "galle", "anuradhapura"]],
  ["adventure-and-hiking", "Adventure & Hiking", "Take the trail through viewpoints, forest paths and open highlands.", ["Walk the trails around Ella", "Explore the high plateau"], ["ella", "nuwara-eliya"]],
  ["luxury-escapes", "Luxury Escapes", "Design a slower route with time for distinctive stays and uninterrupted afternoons.", ["Plan fewer bases", "Pair countryside stays with the coast"], ["bentota", "galle", "sigiriya"]],
  ["tea-country", "Tea Country", "Follow the tastes and landscapes of Sri Lanka's tea-growing hills.", ["Visit a tea estate", "Spend time on the highland railway"], ["nuwara-eliya", "ella"]],
  ["honeymoon", "Honeymoon Experiences", "Build a journey for two around the places and pace that suit you.", ["Combine a coastal stay with the hills", "Keep time for quiet evenings"], ["ella", "bentota", "galle"]],
  ["authentic-local-experiences", "Authentic Local Experiences", "Make room for regional cooking, markets and everyday encounters.", ["Talk to local guides about regional food", "Explore a market or a neighbourhood on foot"], ["kandy", "galle", "anuradhapura"]],
] as const;

const tours = [
  { slug: "sri-lanka-highlights", title: "Sri Lanka Highlights", category: "Culture", places: ["sigiriya", "kandy", "galle"], days: ["Arrival and onward to the Cultural Triangle", "Lion Rock and the water gardens", "Kandy Lake and the Temple of the Tooth", "Galle Fort and the south coast", "Departure"] },
  { slug: "classic-sri-lanka", title: "Classic Sri Lanka", category: "Discovery", places: ["sigiriya", "kandy", "nuwara-eliya", "ella", "galle"], days: ["Arrival and transfer inland", "Sigiriya fortress", "Kandy old town", "Nuwara Eliya tea estate", "Highland railway and Ella", "Ella viewpoints", "Galle Fort walk", "Departure"] },
  { slug: "cultural-wildlife", title: "Culture & Wildlife", category: "Wildlife", places: ["anuradhapura", "sigiriya", "kandy", "ella", "yala"], days: ["Arrival and transfer", "Anuradhapura sacred city", "Reservoirs and countryside", "Sigiriya water gardens", "Kandy temple and lake", "Transfer through the hill country", "Ella on foot", "Yala wetland region", "Guided wildlife drive", "Departure"] },
  { slug: "island-discovery", title: "Island Discovery", category: "Discovery", places: ["anuradhapura", "trincomalee", "sigiriya", "kandy", "ella", "mirissa", "galle"], days: ["Arrival and transfer", "Anuradhapura archaeological sites", "Trincomalee harbour", "Nilaveli coast", "Koneswaram Temple", "Sigiriya and the Cultural Triangle", "Kandy Lake", "Transfer to Ella", "Ella hill walks", "Mirissa coast", "Galle old town", "Departure"] },
  { slug: "luxury-sri-lanka-journey", title: "Luxury Sri Lanka Journey", category: "Luxury", places: ["sigiriya", "kandy", "nuwara-eliya", "ella", "yala", "galle", "bentota"], days: ["Arrival and settle in", "Journey to Sigiriya", "Rock fortress and gardens", "Slow morning in the countryside", "Kandy lake and temple", "Transfer into tea country", "Tea estate visit", "Highland railway", "Ella countryside", "Transfer to Yala", "Wildlife drive", "Galle Fort", "Bentota coast and gardens", "Departure"] },
];

async function main() {
  if (process.env.PREVIEW_CONTENT !== "true" || process.env.VERCEL_ENV === "production") throw new Error("Preview seed requires PREVIEW_CONTENT=true outside Vercel production.");
  const db = database();
  try {
    await db.$transaction(async (tx) => {
      const places = new Map<string, string>();
      const photos = new Map<string, string>();
      for (const [slug, entry] of Object.entries(previewMedia)) {
        const id = `demo-photo-${slug}`;
        const { category, url, width, height, alt, source, license, attribution } = entry;
        const data = { url, width, height, alt, caption: alt, source, license, attribution };
        await tx.media.upsert({ where: { id }, create: { id, ...data }, update: data });
        photos.set(slug, id);
        const galleryId = `demo-gallery-${slug}`;
        const gallery = { category, mediaId: id, featured: slug === "sigiriya", sample: true, published: true };
        await tx.galleryImage.upsert({ where: { id: galleryId }, create: { id: galleryId, ...gallery }, update: gallery });
      }
      for (const destination of destinations) {
        const current = await tx.destination.findUnique({ where: { slug: destination.slug } });
        if (current && !current.sample) continue;
        const data = { ...destination, seasonSource, coverId: photos.get(destination.slug), published: true, sample: true };
        const photo = photos.get(destination.slug);
        const images = photo ? [{ mediaId: photo, position: 0 }] : [];
        const { id } = await tx.destination.upsert({
          where: { slug: data.slug }, create: { ...data, images: { create: images } },
          update: { ...data, images: { deleteMany: {}, create: images } },
        });
        places.set(data.slug, id);
      }
      const packages: { id: string; places: string[] }[] = [];
      const tourCovers = ["sigiriya", "ella", "yala", "trincomalee", "galle"];
      for (const [index, tour] of tours.entries()) {
        const current = await tx.tour.findUnique({ where: { slug: tour.slug } });
        if (current && !current.sample) continue;
        const data = {
          slug: tour.slug, title: tour.title, category: tour.category, duration: tour.days.length, coverId: photos.get(tourCovers[index]),
          summary: tour.places.map((slug) => destinations.find((place) => place.slug === slug)?.title).join(" · "),
          description: "An illustrative route that can be adapted to your dates, preferred pace and travel interests.",
          included: ["Proposed private route planning", "Transport and stays subject to quote"],
          excluded: ["International flights", "Items outside the confirmed quote"],
          published: true, sample: true,
        };
        const route = tour.places.flatMap((slug, position) => {
          const destinationId = places.get(slug);
          return destinationId ? [{ destinationId, position }] : [];
        });
        const images = tour.places.flatMap((slug, position) => {
          const mediaId = photos.get(slug);
          return mediaId ? [{ mediaId, position }] : [];
        });
        const itinerary = tour.days.map((title, index) => ({
          day: index + 1, title,
          description: index === 0 ? "Allow time for the arrival transfer and check-in." : index === tour.days.length - 1 ? "Plan the final transfer around your onward journey." : "Your travel planner can adjust the timing and stops to suit the route and local conditions.",
        }));
        const { id } = await tx.tour.upsert({
          where: { slug: tour.slug },
          create: { ...data, destinations: { create: route }, itinerary: { create: itinerary }, images: { create: images } },
          update: { ...data, destinations: { deleteMany: {}, create: route }, itinerary: { deleteMany: {}, create: itinerary }, images: { deleteMany: {}, create: images } },
        });
        packages.push({ id, places: tour.places });
      }
      const experienceCovers = ["mirissa", "yala", "anuradhapura", "ella", "galle", "tea", "bentota", "kandy"];
      for (const [index, [slug, title, summary, highlights, related]] of experiences.entries()) {
        const current = await tx.experience.findUnique({ where: { slug } });
        if (current && !current.sample) continue;
        const data = { slug, title, summary, description: summary, coverId: photos.get(experienceCovers[index]), highlights: [...highlights], published: true, sample: true };
        const destinations = related.flatMap((slug) => places.has(slug) ? [{ id: places.get(slug)! }] : []);
        const tours = packages.filter((tour) => related.some((slug) => tour.places.includes(slug))).map(({ id }) => ({ id }));
        await tx.experience.upsert({
          where: { slug }, create: { ...data, destinations: { connect: destinations }, tours: { connect: tours } },
          update: { ...data, destinations: { set: destinations }, tours: { set: tours } },
        });
      }
      const hero = previewMedia.sigiriya;
      if (hero) {
        await tx.siteSetting.upsert({ where: { key: "website" }, update: {}, create: {
          key: "website", value: { heroImage: { url: hero.url, alt: hero.alt, width: hero.width, height: hero.height } },
        } });
      }
      const testimonial = {
        id: "sample-traveler-review", name: "Preview traveler", country: "United Kingdom",
        rating: 5, review: "We enjoyed having time to walk through the old towns and slow down in the tea country.",
        published: true, sample: true,
      };
      await tx.testimonial.upsert({ where: { id: testimonial.id }, create: testimonial, update: testimonial });
    });
    console.log("Preview destinations, tours, experiences and demo review seeded.");
  } finally {
    await db.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
