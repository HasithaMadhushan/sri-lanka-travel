import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { database } from "@/lib/db";
import { inquiryLanguage } from "@/lib/inquiry-copy";
import { blockingDepositStatuses, checkoutCurrencies, depositReviewStatuses, payHereConfig } from "@/lib/payhere";
import { demoEnabled } from "@/lib/preview";
import { quoteCopy } from "@/lib/quote-copy";
import { canViewQuote, quoteAmount, quoteDate, verifyQuoteToken } from "@/lib/quotes";
import { getSite } from "@/lib/site";
import { acceptQuote } from "./actions";
import { DepositForm } from "./deposit-form";

type Props = { params: Promise<{ token: string }> };

const getPrivateQuote = cache(async (token: string) => {
  await connection();
  if (demoEnabled()) notFound();
  const id = verifyQuoteToken(token);
  if (!id) notFound();
  const quote = await database().inquiryQuote.findUnique({
    where: { id },
    include: {
      inquiry: { select: { reference: true, status: true, language: true } },
      deposits: { orderBy: { createdAt: "desc" }, take: 1, select: { status: true } },
    },
  });
  if (!quote || !canViewQuote(quote)) notFound();
  return quote;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const quote = await getPrivateQuote((await params).token);
  const { title, description } = quoteCopy[inquiryLanguage(quote.inquiry.language)];
  return { title, description, robots: { index: false, follow: false }, referrer: "no-referrer" };
}

export default async function PrivateQuotePage({ params }: Props) {
  const { token } = await params;
  const quote = await getPrivateQuote(token);
  const language = inquiryLanguage(quote.inquiry.language);
  const copy = quoteCopy[language];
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

  return <main lang={language} className="shell section-space">
    <div className="mx-auto max-w-2xl space-y-6">
      <p className="text-sm text-[var(--muted)]">{site.brand} · {quote.inquiry.reference}</p>
      <h1 className="text-5xl">{copy.heading}</h1>
      <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{quote.summary}</p>
      <dl className="grid gap-4 border-y border-[var(--line)] py-5 sm:grid-cols-3">
        <div><dt>{copy.total}</dt><dd className="font-semibold">{quoteAmount(quote.currency, quote.total, language)}</dd></div>
        {quote.deposit.gt(0) && <div><dt>{copy.deposit}</dt><dd className="font-semibold">{quoteAmount(quote.currency, quote.deposit, language)}</dd></div>}
        <div><dt>{copy.expires}</dt><dd><time dateTime={quote.expiresAt.toISOString()}>{quoteDate(quote.expiresAt, language === "en" ? "en-GB" : language)}</time></dd></div>
      </dl>
      {confirmed ? <p>{copy.confirmed}</p> : quote.acceptedAt
        ? <p role="status">{copy.accepted}{!canStartDeposit && !deposit && ` ${copy.nextSteps}`}</p>
        : <form action={acceptQuote.bind(null, token)}>
          <p className="mb-4">{copy.acceptHelp}</p>
          <button className="button-solid">{copy.accept}</button>
        </form>}
      {deposit && <p role="status">
        {deposit.quoteId !== quote.id || review
          ? copy.review
          : deposit.status === "PAID"
            ? deposit.mode === "SANDBOX" ? copy.testPaid : copy.paid
            : copy.waiting}
      </p>}
      {canStartDeposit && quote.deposits.length > 0 && <p>{copy.retry}</p>}
      {canStartDeposit && <DepositForm token={token} sandbox={config.mode === "SANDBOX"} language={language} />}
    </div>
  </main>;
}
