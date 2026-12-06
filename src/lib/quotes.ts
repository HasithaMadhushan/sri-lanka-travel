import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { Prisma } from "@/generated/prisma/client";

const quoteId = /^[a-z0-9]{20,40}$/;
const signaturePattern = /^[A-Za-z0-9_-]{43}$/;

function signature(id: string) {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET is required for private quote links");
  return createHmac("sha256", secret).update(`travel-quote:v1:${id}`).digest();
}

export function quotePath(id: string) {
  return `/quotes/${id}.${signature(id).toString("base64url")}`;
}

export function verifyQuoteToken(token: string) {
  const [id, given, extra] = token.split(".", 3);
  if (extra !== undefined || !quoteId.test(id) || !given || !signaturePattern.test(given)) return null;
  const decoded = Buffer.from(given, "base64url");
  if (decoded.toString("base64url") !== given) return null;
  const expected = signature(id);
  return timingSafeEqual(expected, decoded) ? id : null;
}

export function canViewQuote(quote: {
  revokedAt: Date | null;
  expiresAt: Date;
  inquiry: { status: string };
}) {
  return !quote.revokedAt && quote.expiresAt > new Date() && quote.inquiry.status !== "CANCELLED";
}

export function quoteAmount(currency: string, amount: { toString(): string }, locale = "en") {
  return new Intl.NumberFormat(locale, {
    style: "currency", currency, currencyDisplay: "code", minimumFractionDigits: 2, maximumFractionDigits: 2,
  })
    .format(Number(amount.toString()));
}

export function quoteDate(value: Date, locale = "en-GB") {
  return new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "Asia/Colombo" }).format(value);
}

export async function lockQuoteInquiry(tx: Prisma.TransactionClient, inquiryId: string) {
  await tx.$queryRaw`SELECT id FROM "Inquiry" WHERE id = ${inquiryId} FOR UPDATE`;
}
