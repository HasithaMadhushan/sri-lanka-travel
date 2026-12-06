import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { database } from "@/lib/db";
import { blockingDepositStatuses, checkoutCurrencies, depositReviewStatuses, payHereConfig } from "@/lib/payhere";
import { demoEnabled } from "@/lib/preview";
import { canViewQuote, quoteAmount, quoteDate, verifyQuoteToken } from "@/lib/quotes";
import { getSite } from "@/lib/site";
import { acceptQuote } from "./actions";
import { DepositForm } from "./deposit-form";

export const metadata: Metadata = {
  title: "Private travel quote",
  description: "Review your private travel quote.",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function PrivateQuotePage({ params }: { params: Promise<{ token: string }> }) {
  await connection();
  if (demoEnabled()) notFound();
  const { token } = await params;
  const id = verifyQuoteToken(token);
  if (!id) notFound();
  const quote = await database().inquiryQuote.findUnique({
    where: { id },
    include: {
      inquiry: { select: { reference: true, status: true } },
      deposits: { orderBy: { createdAt: "desc" }, take: 1, select: { status: true } },
    },
  });
  if (!quote || !canViewQuote(quote)) notFound();
  const site = await getSite();
  const confirmed = quote.inquiry.status === "CONFIRMED";
  const config = payHereConfig();
  const deposits = quote.acceptedAt ? await database().quoteDeposit.findMany({
    where: { quote: { inquiryId: quote.inquiryId }, status: { in: [...blockingDepositStatuses] } },
    select: { quoteId: true, status: true, mode: true },
    orderBy: { createdAt: "desc" },
  }) : [];
  const review = deposits.find(({ status }) => depositReviewStatuses.some((entry) => entry === status));
  const deposit = review ?? deposits.find(({ status }) => status === "PAID") ?? deposits[0];
  const canStartDeposit = !confirmed && !!quote.acceptedAt && !deposit && quote.deposit.gt(0)
    && config && checkoutCurrencies.some((currency) => currency === quote.currency);

  return <main className="shell section-space">
    <div className="mx-auto max-w-2xl space-y-6">
      <p className="text-sm text-[var(--muted)]">{site.brand} · {quote.inquiry.reference}</p>
      <h1 className="text-5xl">Your travel quote</h1>
      <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{quote.summary}</p>
      <dl className="grid gap-4 border-y border-[var(--line)] py-5 sm:grid-cols-3">
        <div><dt>Total</dt><dd className="font-semibold">{quoteAmount(quote.currency, quote.total)}</dd></div>
        {quote.deposit.gt(0) && <div><dt>Deposit required</dt><dd className="font-semibold">{quoteAmount(quote.currency, quote.deposit)}</dd></div>}
        <div><dt>Valid through</dt><dd><time dateTime={quote.expiresAt.toISOString()}>{quoteDate(quote.expiresAt)}</time></dd></div>
      </dl>
      {confirmed ? <p>The agency has marked this inquiry as confirmed.</p> : quote.acceptedAt
        ? <p role="status">Quote accepted.{!canStartDeposit && !deposit && " The agency will contact you with the next steps."}</p>
        : <form action={acceptQuote.bind(null, token)}>
          <p className="mb-4">Accept the price and itinerary above. The agency will follow up to confirm the booking.</p>
          <button className="button-solid">Accept quote</button>
        </form>}
      {deposit && <p role="status">
        {deposit.quoteId !== quote.id || review
          ? "The agency needs to review the deposit for this inquiry."
          : deposit.status === "PAID"
            ? deposit.mode === "SANDBOX" ? "Test deposit received." : "Deposit received."
            : "Checkout is awaiting payment confirmation. Refresh to check again, or contact the agency if you closed the payment page."}
      </p>}
      {canStartDeposit && quote.deposits.length > 0 && <p>The previous checkout ended. You can start a new one below.</p>}
      {canStartDeposit && <DepositForm token={token} sandbox={config.mode === "SANDBOX"} />}
    </div>
  </main>;
}
