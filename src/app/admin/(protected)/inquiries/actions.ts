"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { InquiryStatus } from "@/generated/prisma/enums";
import { requireStaff } from "@/lib/auth";
import { database } from "@/lib/db";
import { deliverInquiryEmail } from "@/lib/inquiry-email";

const identifier = z.string().min(1).max(80);

export async function updateInquiry(form: FormData) {
  const actor = await requireStaff();
  const { id, status, note } = z.object({
    id: identifier, status: z.enum(InquiryStatus), note: z.string().trim().max(3000),
  }).parse(Object.fromEntries(form));
  const db = database();

  await db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Inquiry" WHERE id = ${id} FOR UPDATE`;
    const current = await tx.inquiry.findUniqueOrThrow({ where: { id }, select: { status: true } });
    const changed = current.status !== status;
    if (!changed && !note) return;
    if (changed) {
      await tx.inquiry.update({ where: { id }, data: { status } });
      if (status === "CANCELLED") await tx.inquiryQuote.updateMany({
        where: { inquiryId: id, revokedAt: null }, data: { revokedAt: new Date() },
      });
    }
    await tx.inquiryNote.create({
      data: { inquiryId: id, actorId: actor.id, fromStatus: changed ? current.status : null, toStatus: changed ? status : null, text: note || null },
    });
    await tx.activityLog.create({ data: { actorId: actor.id, entity: "Inquiry", entityId: id, action: changed ? "Changed inquiry status" : "Added inquiry note" } });
  });

  revalidatePath(`/admin/inquiries/${id}`);
  revalidatePath("/admin/inquiries");
  revalidatePath("/admin");
}

export async function retryDelivery(form: FormData) {
  await requireStaff();
  const { id, deliveryId } = z.object({ id: identifier, deliveryId: identifier }).parse(Object.fromEntries(form));
  const delivery = await database().emailDelivery.findFirst({
    where: { id: deliveryId, inquiryId: id, OR: [
      { status: { in: ["FAILED", "PENDING"] } },
      { status: "SENDING", updatedAt: { lt: new Date(Date.now() - 120_000) } },
    ] },
    select: { id: true },
  });
  if (delivery) await deliverInquiryEmail(delivery.id);
  revalidatePath(`/admin/inquiries/${id}`);
}
