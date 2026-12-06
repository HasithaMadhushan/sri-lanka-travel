import { z } from "zod";
import { database } from "@/lib/db";
import { blockingDepositStatuses, checkoutCurrencies, payHereChecksum, payHereConfig, verifyPayHereChecksum } from "@/lib/payhere";
import { canViewQuote, lockQuoteInquiry } from "@/lib/quotes";

const notification = z.object({
  merchant_id: z.string().regex(/^\d{1,32}$/),
  order_id: z.string().regex(/^[a-z0-9]{20,40}$/),
  payhere_amount: z.string().regex(/^\d{1,10}(?:\.\d{1,2})?$/),
  payhere_currency: z.enum(checkoutCurrencies),
  status_code: z.enum(["2", "0", "-1", "-2", "-3"]),
  payment_id: z.string().regex(/^[A-Za-z0-9_-]{1,80}$/).optional(),
  md5sig: z.string(),
}).refine(({ status_code, payment_id }) => !["2", "-3"].includes(status_code) || payment_id !== undefined);

async function readFields(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.length;
    if (bytes > 8192) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const fields = new URLSearchParams(Buffer.concat(chunks).toString("utf8"));
  if (Object.keys(notification.shape).some((key) => fields.getAll(key).length > 1)) return null;
  return Object.fromEntries(fields);
}

export async function POST(request: Request) {
  const config = payHereConfig();
  if (!config) return new Response(null, { status: 404 });
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/x-www-form-urlencoded") {
    return new Response(null, { status: 415 });
  }
  const parsed = notification.safeParse(await readFields(request).catch(() => null));
  if (!parsed.success) return new Response(null, { status: 400 });
  const payload = parsed.data;
  const expected = payHereChecksum(config.secret, payload.merchant_id, payload.order_id,
    payload.payhere_amount, payload.payhere_currency, payload.status_code);
  if (payload.merchant_id !== config.merchantId || !verifyPayHereChecksum(payload.md5sig, expected)) {
    return new Response(null, { status: 401 });
  }

  const db = database();
  const lookup = await db.quoteDeposit.findUnique({
    where: { id: payload.order_id }, select: { quote: { select: { inquiryId: true } } },
  });
  if (!lookup) return new Response(null, { status: 404 });
  const outcome = await db.$transaction(async (tx) => {
    await lockQuoteInquiry(tx, lookup.quote.inquiryId);
    const attempt = await tx.quoteDeposit.findUnique({
      where: { id: payload.order_id }, include: { quote: { include: { inquiry: { select: { status: true } } } } },
    });
    if (!attempt) return 404;
    if (attempt.mode !== config.mode || attempt.currency !== payload.payhere_currency
        || !attempt.amount.equals(payload.payhere_amount)) return 409;

    let status = attempt.status;
    const receipts = [...attempt.providerPaymentIds];
    if (payload.status_code === "2" || payload.status_code === "-3") {
      const paymentId = payload.payment_id!;
      const known = receipts.includes(paymentId);
      if (!known) receipts.push(paymentId);
      if (payload.status_code === "-3") {
        status = receipts.length > 1 || status === "REVIEW" ? "REVIEW" : "CHARGEDBACK";
      } else if (!known) {
        const otherDeposit = await tx.quoteDeposit.findFirst({
          where: {
            id: { not: attempt.id }, quote: { inquiryId: attempt.quote.inquiryId },
            status: { in: [...blockingDepositStatuses] },
          },
          select: { id: true },
        });
        status = status === "RELEASED" || receipts.length > 1 || otherDeposit || !canViewQuote(attempt.quote) ? "REVIEW" : "PAID";
      }
    } else if (status === "STARTED" || status === "PENDING") {
      status = payload.status_code === "0" ? "PENDING" : payload.status_code === "-1" ? "CANCELLED" : "FAILED";
    }
    if (status !== attempt.status || receipts.length !== attempt.providerPaymentIds.length) {
      await tx.quoteDeposit.update({ where: { id: attempt.id }, data: { status, providerPaymentIds: receipts } });
      await tx.activityLog.create({
        data: { entity: "QuoteDeposit", entityId: attempt.id, action: `PayHere deposit ${status.toLowerCase()}` },
      });
    }
    return 200;
  });
  return new Response(null, { status: outcome });
}
