"use server";

import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { database } from "@/lib/db";
import { demoEnabled } from "@/lib/preview";
import { canViewQuote, lockQuoteInquiry, verifyQuoteToken } from "@/lib/quotes";

export async function acceptQuote(token: string) {
  if (demoEnabled()) notFound();
  const id = verifyQuoteToken(token);
  if (!id) notFound();
  const db = database();
  const relation = await db.inquiryQuote.findUnique({ where: { id }, select: { inquiryId: true } });
  if (!relation) notFound();
  await db.$transaction(async (tx) => {
    await lockQuoteInquiry(tx, relation.inquiryId);
    const quote = await tx.inquiryQuote.findUnique({
      where: { id }, include: { inquiry: { select: { status: true } } },
    });
    if (!quote || !canViewQuote(quote)) notFound();
    if (quote.acceptedAt || quote.inquiry.status === "CONFIRMED") return;
    await tx.inquiryQuote.update({ where: { id }, data: { acceptedAt: new Date() } });
    await tx.activityLog.create({ data: { entity: "InquiryQuote", entityId: id, action: "Traveler accepted travel quote" } });
  });
  revalidatePath(`/admin/inquiries/${relation.inquiryId}`);
  redirect(`/quotes/${token}`);
}
