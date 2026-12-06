import type { InquiryQuote, InquiryStatus, QuoteDeposit } from "@/generated/prisma/client";
import { sriLankanDate } from "@/lib/inquiry-schema";
import { unresolvedDepositStatuses } from "@/lib/payhere";
import { canViewQuote, quoteAmount, quoteDate, quotePath } from "@/lib/quotes";
import { releaseDeposit } from "../deposit-actions";
import { issueQuote, withdrawQuote } from "../quote-actions";

const feedback: Record<string, string> = {
  issued: "Quote issued. Share its private link with the traveler.",
  withdrawn: "Quote withdrawn and its link disabled.",
  accepted: "Withdraw the accepted quote before issuing a replacement.",
  invalid: "Enter a quote total above zero, a deposit no greater than the total, and an expiry date of today or later.",
  unavailable: "This inquiry or quote is no longer available for that action.",
  "deposit-released": "Checkout released. The traveler can start another checkout if the quote is still valid.",
  "deposit-invalid": "Confirm the PayHere check and enter a reason before releasing the checkout.",
  "deposit-unavailable": "This checkout has changed and cannot be released.",
};

export function QuotePanel({ inquiryId, status, quotes, result }: {
  inquiryId: string;
  status: InquiryStatus;
  quotes: (InquiryQuote & { deposits: QuoteDeposit[] })[];
  result?: string;
}) {
  const canIssue = status !== "CONFIRMED" && status !== "CANCELLED";
  const acceptedQuote = quotes.some(({ acceptedAt, revokedAt }) => acceptedAt && !revokedAt);
  return <section>
    <h2>Travel quotes</h2>
    {result && Object.hasOwn(feedback, result) && (
      <p role={["issued", "withdrawn", "deposit-released"].includes(result) ? "status" : "alert"}>{feedback[result]}</p>
    )}
    {quotes.length > 0 && <ul className="divide-y divide-[var(--line)]">
      {quotes.map((quote) => {
        const available = canViewQuote({ ...quote, inquiry: { status } });
        const label = quote.revokedAt ? "Withdrawn" : quote.acceptedAt ? "Accepted" : available ? "Awaiting response" : "Expired";
        return <li className="py-4" key={quote.id}>
          <p><strong>{quoteAmount(quote.currency, quote.total)}</strong> · {label} · Valid through {quoteDate(quote.expiresAt)}</p>
          {quote.deposit.gt(0) && <p>Deposit {quoteAmount(quote.currency, quote.deposit)}</p>}
          <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{quote.summary}</p>
          {quote.deposits.length > 0 && <ul className="mt-2 list-disc pl-5">
            {quote.deposits.map((deposit) => (
              <li key={deposit.id}>
                {quoteAmount(deposit.currency, deposit.amount)} · {deposit.status.replaceAll("_", " ").toLowerCase()}
                {deposit.mode === "SANDBOX" && " · test"}
                {" · Order "}{deposit.id}
                {deposit.providerPaymentIds.length > 0 && ` · PayHere ${deposit.providerPaymentIds.join(", ")}`}
                {unresolvedDepositStatuses.some((entry) => entry === deposit.status) && <details className="my-2">
                  <summary>Release checkout</summary>
                  <form action={releaseDeposit.bind(null, inquiryId, deposit.id)} className="admin-editor mt-3">
                    <label className="admin-check">
                      <input type="checkbox" name="verified" value="yes" required />
                      I checked PayHere and confirmed this order has no completed or pending charge.
                    </label>
                    <label>Reason<textarea name="reason" rows={2} maxLength={300} required /></label>
                    <p>Releasing this checkout allows another attempt. It does not cancel a PayHere payment.</p>
                    <button className="button-solid">Release checkout</button>
                  </form>
                </details>}
              </li>
            ))}
          </ul>}
          {available && <a className="text-link mt-2" href={quotePath(quote.id)} target="_blank" rel="noreferrer">Open private quote link</a>}
          {!quote.revokedAt && canIssue && <form action={withdrawQuote.bind(null, inquiryId, quote.id)} className="mt-2">
            <button className="text-link">Withdraw quote</button>
          </form>}
        </li>;
      })}
    </ul>}
    {canIssue && !acceptedQuote && <form action={issueQuote.bind(null, inquiryId)} className="admin-editor mt-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="sm:col-span-2">Quote for the traveler<textarea name="summary" required rows={4} maxLength={4000} /></label>
        <label>Currency code<input name="currency" maxLength={3} minLength={3} required defaultValue="USD" /></label>
        <label>Total<input name="total" inputMode="decimal" placeholder="1500.00" required /></label>
        <label>Deposit (optional)<input name="deposit" inputMode="decimal" placeholder="300.00" /></label>
        <label>Valid through (Sri Lanka time)<input name="validThrough" type="date" min={sriLankanDate()} required /></label>
      </div>
      {quotes.some(({ revokedAt }) => !revokedAt) && <p>Issuing a replacement disables the current quote link.</p>}
      <button className="button-solid">Issue quote</button>
    </form>}
  </section>;
}
