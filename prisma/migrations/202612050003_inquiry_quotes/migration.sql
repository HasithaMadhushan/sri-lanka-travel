CREATE TABLE "InquiryQuote" (
    "id" TEXT NOT NULL,
    "inquiryId" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "total" DECIMAL(12,2) NOT NULL,
    "deposit" DECIMAL(12,2) NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "acceptedAt" TIMESTAMP(3),
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InquiryQuote_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "InquiryQuote_amounts_check"
        CHECK ("total" > 0 AND "deposit" >= 0 AND "deposit" <= "total")
);

CREATE INDEX "InquiryQuote_inquiryId_createdAt_idx" ON "InquiryQuote"("inquiryId", "createdAt");
CREATE UNIQUE INDEX "InquiryQuote_one_current_per_inquiry_idx" ON "InquiryQuote"("inquiryId") WHERE "revokedAt" IS NULL;

ALTER TABLE "InquiryQuote" ADD CONSTRAINT "InquiryQuote_inquiryId_fkey"
FOREIGN KEY ("inquiryId") REFERENCES "Inquiry"("id") ON DELETE CASCADE ON UPDATE CASCADE;
