CREATE TYPE "DepositStatus" AS ENUM ('STARTED', 'PENDING', 'PAID', 'FAILED', 'CANCELLED', 'CHARGEDBACK', 'REVIEW');
CREATE TYPE "PayHereMode" AS ENUM ('SANDBOX', 'LIVE');

CREATE TABLE "QuoteDeposit" (
    "id" TEXT NOT NULL,
    "quoteId" TEXT NOT NULL,
    "mode" "PayHereMode" NOT NULL,
    "status" "DepositStatus" NOT NULL DEFAULT 'STARTED',
    "currency" CHAR(3) NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "providerPaymentIds" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "QuoteDeposit_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "QuoteDeposit_amount_check" CHECK ("amount" > 0)
);

CREATE INDEX "QuoteDeposit_quoteId_createdAt_idx" ON "QuoteDeposit"("quoteId", "createdAt");
ALTER TABLE "QuoteDeposit" ADD CONSTRAINT "QuoteDeposit_quoteId_fkey"
FOREIGN KEY ("quoteId") REFERENCES "InquiryQuote"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
