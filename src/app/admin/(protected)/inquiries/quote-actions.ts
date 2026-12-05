"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { requireStaff } from "@/lib/auth";
import { database } from "@/lib/db";
import { sriLankanDate } from "@/lib/inquiry-schema";
import { lockQuoteInquiry } from "@/lib/quotes";

const identifier = z.string().regex(/^[a-z0-9]{20,40}$/);
const amount = z.string().trim().regex(/^\d{1,10}(?:\.\d{1,2})?$/).transform((value) => new Prisma.Decimal(value));
const quoteFields = z.object({
  summary: z.string().trim().min(1).max(4000),
  currency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/),
  total: amount,
  deposit: amount,
  validThrough: z.iso.date(),
}).refine(({ total, deposit }) => total.gt(0) && deposit.lte(total));

export async function issueQuote(inquiryId: string, form: FormData) {
  const actor = await requireStaff();
  if (!identifier.safeParse(inquiryId).success) redirect("/admin/inquiries");
  const path = `/admin/inquiries/${inquiryId}`;
  const parsed = quoteFields.safeParse({
    summary: form.get("summary"),
    currency: form.get("currency"),
    total: form.get("total"),
    deposit: form.get("deposit") || "0",
    validThrough: form.get("validThrough"),
  });
  if (!parsed.success || parsed.data.validThrough < sriLankanDate()) redirect(`${path}?quote=invalid`);
  const { validThrough, ...values } = parsed.data;
  const expiresAt = new Date(`${validThrough}T23:59:59.999+05:30`);
  const result = await database().$transaction(async (tx) => {
    await lockQuoteInquiry(tx, inquiryId);
    const inquiry = await tx.inquiry.findUnique({ where: { id: inquiryId }, select: { status: true } });
    if (!inquiry || inquiry.status === "CONFIRMED" || inquiry.status === "CANCELLED") return "unavailable";
    const accepted = await tx.inquiryQuote.findFirst({
      where: { inquiryId, revokedAt: null, acceptedAt: { not: null } }, select: { id: true },
    });
    if (accepted) return "accepted";
    await tx.inquiryQuote.updateMany({ where: { inquiryId, revokedAt: null }, data: { revokedAt: new Date() } });
    const quote = await tx.inquiryQuote.create({ data: { inquiryId, ...values, expiresAt } });
    if (inquiry.status !== "QUOTED") {
      await tx.inquiry.update({ where: { id: inquiryId }, data: { status: "QUOTED" } });
      await tx.inquiryNote.create({
        data: { inquiryId, actorId: actor.id, fromStatus: inquiry.status, toStatus: "QUOTED" },
      });
    }
    await tx.activityLog.create({ data: { actorId: actor.id, entity: "InquiryQuote", entityId: quote.id, action: "Issued travel quote" } });
    return "issued";
  });
  revalidatePath(path);
  revalidatePath("/admin/inquiries");
  revalidatePath("/admin");
  redirect(`${path}?quote=${result}`);
}

export async function withdrawQuote(inquiryId: string, quoteId: string) {
  const actor = await requireStaff();
  if (!identifier.safeParse(inquiryId).success || !identifier.safeParse(quoteId).success) redirect("/admin/inquiries");
  const result = await database().$transaction(async (tx) => {
    await lockQuoteInquiry(tx, inquiryId);
    const inquiry = await tx.inquiry.findUnique({ where: { id: inquiryId }, select: { status: true } });
    if (!inquiry || inquiry.status === "CONFIRMED") return "unavailable";
    const revoked = await tx.inquiryQuote.updateMany({ where: { id: quoteId, inquiryId, revokedAt: null }, data: { revokedAt: new Date() } });
    if (!revoked.count) return "unavailable";
    await tx.activityLog.create({ data: { actorId: actor.id, entity: "InquiryQuote", entityId: quoteId, action: "Withdrew travel quote" } });
    return "withdrawn";
  });
  revalidatePath(`/admin/inquiries/${inquiryId}`);
  redirect(`/admin/inquiries/${inquiryId}?quote=${result}`);
}
