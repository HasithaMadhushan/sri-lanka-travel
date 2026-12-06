const [argument, ...flags] = process.argv.slice(2);
const callbackOnly = flags.includes("--callback-only");
const base = argument ? URL.parse(argument) : null;
const local = base?.hostname === "localhost" || base?.hostname === "127.0.0.1" || base?.hostname === "[::1]";

if (!base || (base.protocol !== "https:" && !(local && base.protocol === "http:"))
  || base.username || base.password || base.pathname !== "/" || base.search || base.hash
  || flags.some((flag) => flag !== "--callback-only")) {
  console.error("Usage: npm run check:staging -- https://staging.example.com [--callback-only]");
  process.exit(2);
}

const credentials = callbackOnly ? undefined : process.env.STAGING_CHECK_BASIC_AUTH;
if (credentials && base.protocol !== "https:") {
  console.error("HTTP Basic credentials require an HTTPS staging origin.");
  process.exit(2);
}

const origin = base.origin;
const headers = new Headers({ "User-Agent": "Twitterbot/1.0" });
if (credentials) headers.set("Authorization", `Basic ${Buffer.from(credentials).toString("base64")}`);

function request(path: string, options: RequestInit = {}) {
  return fetch(new URL(path, origin), { headers, ...options, redirect: "manual", signal: AbortSignal.timeout(15_000) });
}

function check(condition: boolean, message: string) {
  if (!condition) throw new Error(message);
}

function checkPage(response: Response, path: string) {
  check(response.status === 200, `${path} returned HTTP ${response.status}, expected 200.`);
  const directives = response.headers.get("x-robots-tag")?.split(",").map((value) => value.trim().toLowerCase());
  check(directives?.includes("noindex") === true, `${path} has no X-Robots-Tag noindex directive.`);
}

const checks: [string, () => Promise<void>][] = [];
if (!callbackOnly) checks.push(
  ["Public pages and canonical origin", async () => {
    await Promise.all(["/", "/tours", "/destinations", "/guides"].map(async (path) => {
      const response = await request(path);
      checkPage(response, path);
      const html = await response.text();
      const tag = html.match(/<link\b[^>]*\brel=["']canonical["'][^>]*>/i)?.[0];
      const canonical = tag?.match(/\bhref=["']([^"']+)["']/i)?.[1];
      check(Boolean(canonical && URL.parse(canonical)?.href === new URL(path, origin).href),
        `${path} has a missing or unexpected canonical URL.`);
    }));
  }],
  ["Staging sitemap and crawler rules", async () => {
    const [sitemap, robots] = await Promise.all([request("/sitemap.xml"), request("/robots.txt")]);
    check(sitemap.status === 200, `/sitemap.xml returned HTTP ${sitemap.status}.`);
    const xml = await sitemap.text();
    check(/<urlset\b/.test(xml) && !/<loc\b/.test(xml), "Staging must return an empty XML sitemap.");
    check(robots.status === 200, `/robots.txt returned HTTP ${robots.status}.`);
    const rules = await robots.text();
    check(!/^\s*(?:Sitemap\s*:|Disallow\s*:\s*\/\s*$)/im.test(rules),
      "Staging robots.txt must let crawlers read the noindex directive and omit the sitemap URL.");
  }],
  ["Anonymous dashboard protection", async () => {
    const [dashboard, signIn] = await Promise.all([request("/admin"), request("/admin/sign-in")]);
    const destination = URL.parse(dashboard.headers.get("location") ?? "", origin);
    check([302, 303, 307, 308].includes(dashboard.status)
      && destination?.href === new URL("/admin/sign-in", origin).href,
      "/admin did not redirect the anonymous visitor to the application's sign-in page.");
    checkPage(signIn, "/admin/sign-in");
  }],
);

checks.push(["Public PayHere callback routing", async () => {
  // An empty form is rejected before signature validation or database access.
  const response = await request("/api/payhere/notify", {
    method: "POST", headers: {}, body: new URLSearchParams(),
  });
  check(response.status === 400,
    `The unauthenticated callback returned HTTP ${response.status}, expected 400 for an empty form. Check routing, access rules and PayHere sandbox configuration.`);
}]);

async function main() {
  const results = await Promise.allSettled(checks.map(([, run]) => run()));
  for (const [index, result] of results.entries()) {
    const name = checks[index][0];
    if (result.status === "fulfilled") console.log(`PASS  ${name}`);
    else {
      console.error(`FAIL  ${name}. ${result.reason instanceof Error ? result.reason.message : "Check failed."}`);
      process.exitCode = 1;
    }
  }
}

void main();

export {};
