"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { database } from "@/lib/db";
import { unresolvedDepositStatuses } from "@/lib/payhere";
import { lockQuoteInquiry } from "@/lib/quotes";

const identifier = z.string().regex(/^[a-z0-9]{20,40}$/);

export async function releaseDeposit(inquiryId: string, depositId: string, form: FormData) {
  const actor = await requireStaff();
  if (!identifier.safeParse(inquiryId).success || !identifier.safeParse(depositId).success) redirect("/admin/inquiries");
  const path = `/admin/inquiries/${inquiryId}`;
  const reason = z.string().trim().min(1).max(300).safeParse(form.get("reason"));
  if (form.get("verified") !== "yes" || !reason.success) redirect(`${path}?quote=deposit-invalid`);

  const released = await database().$transaction(async (tx) => {
    await lockQuoteInquiry(tx, inquiryId);
    const updated = await tx.quoteDeposit.updateMany({
      where: { id: depositId, quote: { inquiryId }, status: { in: [...unresolvedDepositStatuses] } },
      data: { status: "RELEASED" },
    });
    if (!updated.count) return false;
    await tx.activityLog.create({
      data: { actorId: actor.id, entity: "QuoteDeposit", entityId: depositId, action: `Released checkout: ${reason.data}` },
    });
    return true;
  });
  revalidatePath(path);
  redirect(`${path}?quote=${released ? "deposit-released" : "deposit-unavailable"}`);
}
