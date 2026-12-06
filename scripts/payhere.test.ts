import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import test from "node:test";
import { POST } from "../src/app/api/payhere/notify/route";
import { database } from "../src/lib/db";
import { payHereConfig } from "../src/lib/payhere";

test("staging allows sandbox deposits with approved content and blocks live checkout", (context) => {
  const env = {
    STAGING_MODE: "true",
    PORTFOLIO_DEMO: "false",
    PREVIEW_CONTENT: "false",
    VERCEL_ENV: "",
    PAYHERE_MODE: "sandbox",
    PAYHERE_MERCHANT_ID: "990001",
    PAYHERE_MERCHANT_SECRET: "staging-test",
    NEXT_PUBLIC_SITE_URL: "https://staging.example.test",
  };
  const previous = Object.keys(env).map((key) => [key, process.env[key]] as const);
  context.after(() => {
    for (const [key, value] of previous) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
  Object.assign(process.env, env);
  assert.equal(payHereConfig()?.mode, "SANDBOX");
  process.env.PAYHERE_MODE = "live";
  assert.equal(payHereConfig(), null);
  process.env.STAGING_MODE = "false";
  assert.equal(payHereConfig()?.mode, "LIVE");
});

test("released deposit callbacks are checked and sent to review without confirming the booking", async () => {
  assert.equal(process.env.PREVIEW_CONTENT, "true", "Use a preview database.");
  assert.notEqual(process.env.VERCEL_ENV, "production");
  process.env.PORTFOLIO_DEMO = "false";
  process.env.PAYHERE_MODE = "sandbox";
  process.env.PAYHERE_MERCHANT_ID = "990001";
  process.env.PAYHERE_MERCHANT_SECRET = randomUUID();
  process.env.NEXT_PUBLIC_SITE_URL = "https://travel.example.test";
  const db = database();
  const marker = randomUUID();
  const traveler = { name: "Payment Test", email: `${marker}@example.test`, phone: "+12025550143", country: "United States" };
  const inquiry = await db.inquiry.create({
    data: {
      ...traveler, customer: { create: traveler },
      reference: `TEST-${marker}`, idempotencyKey: marker, requestHash: marker,
      status: "QUOTED", preferredPlace: "Flexible", arrival: new Date("2030-01-01"), departure: new Date("2030-01-08"),
      adults: 2, children: 0, style: "Tailor-made", message: "",
    },
  });

  try {
    const quote = await db.inquiryQuote.create({
      data: {
        inquiryId: inquiry.id, summary: "Test quote", currency: "USD", total: 1500, deposit: 300,
        acceptedAt: new Date(), expiresAt: new Date(Date.now() + 86_400_000),
      },
    });
    const first = await db.quoteDeposit.create({
      data: { quoteId: quote.id, mode: "SANDBOX", status: "RELEASED", amount: 300, currency: "USD" },
    });
    const attemptStatus = async () => (await db.quoteDeposit.findUniqueOrThrow({ where: { id: first.id } })).status;
    const hash = (value: string) => createHash("md5").update(value).digest("hex").toUpperCase();
    const notify = (statusCode: string, amount = "300.00", signed = true) => {
      const merchantId = process.env.PAYHERE_MERCHANT_ID!;
      const md5sig = signed
        ? hash(merchantId + first.id + amount + "USD" + statusCode + hash(process.env.PAYHERE_MERCHANT_SECRET!))
        : "0".repeat(32);
      return POST(new Request("http://localhost/api/payhere/notify", { method: "POST", body: new URLSearchParams({
        merchant_id: merchantId, order_id: first.id, payhere_amount: amount, payhere_currency: "USD",
        status_code: statusCode, payment_id: "test-receipt", md5sig,
      }) }));
    };
    assert.equal((await notify("2", "300.00", false)).status, 401);
    assert.equal((await notify("2", "1.00")).status, 409);
    assert.equal((await notify("0")).status, 200);
    assert.equal(await attemptStatus(), "RELEASED");
    const callbacks = await Promise.all([notify("2"), notify("2")]);
    assert.ok(callbacks.every((response) => response.status === 200));
    const payment = await db.quoteDeposit.findUniqueOrThrow({ where: { id: first.id } });
    assert.equal(payment.status, "REVIEW");
    assert.deepEqual(payment.providerPaymentIds, ["test-receipt"]);
    assert.equal(await db.activityLog.count({ where: { entity: "QuoteDeposit", entityId: first.id } }), 1);
    assert.equal((await db.inquiry.findUniqueOrThrow({ where: { id: inquiry.id } })).status, "QUOTED");
  } finally {
    const attempts = await db.quoteDeposit.findMany({ where: { quote: { inquiryId: inquiry.id } }, select: { id: true } });
    await db.$transaction([
      db.activityLog.deleteMany({ where: { entity: "QuoteDeposit", entityId: { in: attempts.map(({ id }) => id) } } }),
      db.quoteDeposit.deleteMany({ where: { quote: { inquiryId: inquiry.id } } }),
      db.inquiry.delete({ where: { id: inquiry.id } }),
      db.customer.delete({ where: { id: inquiry.customerId } }),
    ]);
    await db.$disconnect();
  }
});
