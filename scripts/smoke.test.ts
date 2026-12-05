import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { once } from "node:events";
import test from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { database } from "../src/lib/db";
import { hashPassword } from "../src/lib/password";
import { sriLankanDate } from "../src/lib/inquiry-schema";

test("built application saves a tour inquiry and protects the admin dashboard", { timeout: 45_000 }, async () => {
  assert.equal(process.env.PREVIEW_CONTENT, "true", "Use a seeded preview database.");
  assert.notEqual(process.env.ENABLE_INQUIRY_EMAIL, "true", "Disable live email for this test.");
  const base = "http://localhost:3160";
  const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--port", "3160"], {
    env: { ...process.env, NEXTAUTH_URL: base }, stdio: "inherit",
  });
  const db = database();
  const marker = randomUUID();
  const travelerEmail = `smoke-${marker}@example.test`;
  const adminEmail = `admin-${marker}@example.test`;
  const password = randomBytes(24).toString("hex");
  try {
    let ready = false;
    for (let attempt = 0; attempt < 30; attempt++) {
      ready = (await fetch(`${base}/robots.txt`, { signal: AbortSignal.timeout(1000) }).catch(() => null))?.ok ?? false;
      if (ready || server.exitCode !== null) break;
      await delay(250);
    }
    assert.ok(ready, "Next.js preview did not start.");
    const denied = await fetch(`${base}/admin`, { redirect: "manual" });
    assert.equal(denied.status, 307);
    assert.equal(denied.headers.get("location"), "/admin/sign-in");
    const anonymousGuideEditor = await fetch(`${base}/admin/guides/new`, { redirect: "manual" });
    assert.equal(anonymousGuideEditor.status, 307);
    assert.equal(anonymousGuideEditor.headers.get("location"), "/admin/sign-in");

    const tour = await fetch(`${base}/tours/classic-sri-lanka`);
    assert.equal(tour.status, 200);
    assert.match(await tour.text(), /Day-by-day itinerary/);
    const now = Date.now();
    const arrival = sriLankanDate(new Date(now + 7 * 86_400_000));
    const departure = sriLankanDate(new Date(now + 14 * 86_400_000));
    const body = {
      name: "Smoke Test Traveler", email: travelerEmail, phone: "+12025550143", country: "United States",
      preferredPlace: "Flexible", arrival, departure, adults: 2, children: 0, style: "Tailor-made", budget: "",
      message: "", destination: "", tour: "classic-sri-lanka", experience: "", website: "",
    };
    const submit = (data: typeof body, key: string) => fetch(`${base}/api/inquiries`, {
      method: "POST", headers: { "content-type": "application/json", "idempotency-key": key }, body: JSON.stringify(data),
    });
    assert.equal((await submit({ ...body, departure: arrival }, randomUUID())).status, 422);
    const first = await submit(body, marker);
    const saved = await first.json();
    assert.equal(first.status, 201, JSON.stringify(saved));
    assert.match(saved.reference, /^SL-/);
    const replay = await submit(body, marker);
    assert.equal(replay.status, 200);
    assert.deepEqual(await replay.json(), saved);
    assert.equal((await submit({ ...body, message: "Changed" }, marker)).status, 409);
    const inquiry = await db.inquiry.findUniqueOrThrow({
      where: { idempotencyKey: marker },
      include: { deliveries: true, tour: true },
    });
    assert.equal(inquiry.reference, saved.reference);
    assert.equal(inquiry.tour?.slug, "classic-sri-lanka");
    assert.equal(inquiry.deliveries.length, 2);
    assert.ok(inquiry.deliveries.every(({ status }) => status === "DISABLED"));

    const expiredQuote = await db.inquiryQuote.create({
      data: { inquiryId: inquiry.id, summary: "Expired quote", currency: "USD", total: 1500, deposit: 300, expiresAt: new Date(0) },
    });
    const signature = createHmac("sha256", process.env.AUTH_SECRET!).update(`travel-quote:v1:${expiredQuote.id}`).digest("base64url");
    assert.equal((await fetch(`${base}/quotes/${expiredQuote.id}.${signature}`)).status, 404);
    assert.equal((await fetch(`${base}/quotes/invalid-link`)).status, 404);

    await db.user.create({
      data: { name: "Smoke Test Administrator", email: adminEmail, role: "ADMIN", passwordHash: await hashPassword(password) },
    });
    const csrf = await fetch(`${base}/api/auth/csrf`);
    const csrfCookies = csrf.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ");
    const { csrfToken } = await csrf.json();
    const signIn = await fetch(`${base}/api/auth/callback/credentials`, {
      method: "POST", redirect: "manual", headers: { "content-type": "application/x-www-form-urlencoded", cookie: csrfCookies },
      body: new URLSearchParams({ csrfToken, email: adminEmail, password, callbackUrl: `${base}/admin`, json: "true" }),
    });
    const cookies = signIn.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ");
    assert.match(cookies, /next-auth\.session-token=/);
    const dashboard = await fetch(`${base}/admin`, { headers: { cookie: cookies }, redirect: "manual" });
    assert.equal(dashboard.status, 200);
    assert.match(await dashboard.text(), new RegExp(saved.reference));
    const guideEditor = await fetch(`${base}/admin/guides/new`, { headers: { cookie: cookies }, redirect: "manual" });
    assert.equal(guideEditor.status, 200);
    await db.user.update({ where: { email: adminEmail }, data: { role: "STAFF" } });
    const forbidden = await fetch(`${base}/admin/catalog/destinations/new`, { headers: { cookie: cookies }, redirect: "manual" });
    assert.equal(forbidden.status, 307);
    assert.equal(forbidden.headers.get("location"), "/admin");
    const staffGuideEditor = await fetch(`${base}/admin/guides/new`, { headers: { cookie: cookies }, redirect: "manual" });
    assert.equal(staffGuideEditor.status, 307);
    assert.equal(staffGuideEditor.headers.get("location"), "/admin");
  } finally {
    const exited = server.exitCode === null && server.signalCode === null ? once(server, "exit") : Promise.resolve();
    server.kill();
    try {
      await db.$transaction([
        db.inquiry.deleteMany({ where: { idempotencyKey: marker } }),
        db.customer.deleteMany({ where: { email: travelerEmail } }),
        db.user.deleteMany({ where: { email: adminEmail } }),
      ]);
    } finally {
      await db.$disconnect();
      await exited;
    }
  }
});
