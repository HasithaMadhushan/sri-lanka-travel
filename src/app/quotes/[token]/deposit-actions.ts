"use server";

import { z } from "zod";
import { database } from "@/lib/db";
import { blockingDepositStatuses, checkoutCurrencies, payHereChecksum, payHereConfig } from "@/lib/payhere";
import { canViewQuote, lockQuoteInquiry, verifyQuoteToken } from "@/lib/quotes";

const field = (max: number) => z.string().trim().min(1).max(max);
const billing = z.object({
  first_name: field(80), last_name: field(80), email: z.email().trim().max(254),
  phone: z.string().trim().regex(/^\+?[\d ().-]{7,30}$/),
  address: field(180), city: field(100), country: field(100),
});

export type DepositState = {
  error?: string;
  checkout?: { endpoint: string; fields: Record<string, string> };
};

export async function startDeposit(token: string, _previous: DepositState, form: FormData): Promise<DepositState> {
  const config = payHereConfig();
  if (!config || token.length > 100) return { error: "Online deposits are unavailable for this quote." };
  const quoteId = verifyQuoteToken(token);
  if (!quoteId) return { error: "This quote is unavailable." };
  const contacts = billing.safeParse(Object.fromEntries(form));
  if (!contacts.success) return { error: "Check the billing details and try again." };

  const db = database();
  const relation = await db.inquiryQuote.findUnique({ where: { id: quoteId }, select: { inquiryId: true } });
  if (!relation) return { error: "This quote is unavailable." };
  const result = await db.$transaction(async (tx) => {
    await lockQuoteInquiry(tx, relation.inquiryId);
    const quote = await tx.inquiryQuote.findUnique({
      where: { id: quoteId }, include: { inquiry: { select: { status: true, reference: true } } },
    });
    if (!quote || !canViewQuote(quote) || !quote.acceptedAt || quote.inquiry.status === "CONFIRMED"
        || !quote.deposit.gt(0) || !checkoutCurrencies.some((currency) => currency === quote.currency)) {
      return { error: "Online deposits are unavailable for this quote." };
    }
    const outstanding = await tx.quoteDeposit.findFirst({
      where: { quote: { inquiryId: relation.inquiryId }, status: { in: [...blockingDepositStatuses] } },
      select: { id: true },
    });
    if (outstanding) return { error: "A deposit already exists for this inquiry. Refresh to check its status." };

    const attempt = await tx.quoteDeposit.create({
      data: { quoteId, mode: config.mode, currency: quote.currency, amount: quote.deposit },
    });
    const amount = attempt.amount.toFixed(2);
    const returnUrl = new URL(`/quotes/${token}`, config.origin).href;
    return { checkout: {
      endpoint: config.endpoint,
      fields: {
        ...contacts.data,
        merchant_id: config.merchantId,
        return_url: returnUrl,
        cancel_url: returnUrl,
        notify_url: new URL("/api/payhere/notify", config.origin).href,
        order_id: attempt.id,
        items: `Travel deposit ${quote.inquiry.reference}`,
        currency: attempt.currency,
        amount,
        hash: payHereChecksum(config.secret, config.merchantId, attempt.id, amount, attempt.currency),
      },
    } };
  });
  return result;
}
