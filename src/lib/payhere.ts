import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { demoEnabled, previewEnabled, stagingEnabled } from "@/lib/preview";

export const checkoutCurrencies = ["LKR", "USD"] as const;
export const unresolvedDepositStatuses = ["STARTED", "PENDING"] as const;
export const depositReviewStatuses = ["REVIEW", "CHARGEDBACK"] as const;
export const blockingDepositStatuses = [...unresolvedDepositStatuses, "PAID", ...depositReviewStatuses] as const;

export function payHereConfig() {
  const mode = process.env.PAYHERE_MODE;
  if (demoEnabled() || (mode !== "sandbox" && mode !== "live")) return null;
  if (mode === "live" && (stagingEnabled() || previewEnabled() || process.env.VERCEL_ENV === "preview")) return null;
  const merchantId = process.env.PAYHERE_MERCHANT_ID?.trim();
  const secret = process.env.PAYHERE_MERCHANT_SECRET?.trim();
  const siteUrl = URL.parse(process.env.NEXT_PUBLIC_SITE_URL ?? "");
  if (!merchantId || !/^\d+$/.test(merchantId) || !secret || siteUrl?.protocol !== "https:") return null;
  return {
    mode: mode === "sandbox" ? "SANDBOX" as const : "LIVE" as const,
    endpoint: mode === "sandbox" ? "https://sandbox.payhere.lk/pay/checkout" : "https://www.payhere.lk/pay/checkout",
    merchantId,
    secret,
    origin: siteUrl.origin,
  };
}

function md5(value: string) {
  return createHash("md5").update(value).digest("hex").toUpperCase();
}

export function payHereChecksum(secret: string, ...fields: string[]) {
  return md5(fields.join("") + md5(secret));
}

export function verifyPayHereChecksum(given: string, expected: string) {
  return /^[A-Fa-f0-9]{32}$/.test(given)
    && timingSafeEqual(Buffer.from(given, "hex"), Buffer.from(expected, "hex"));
}
