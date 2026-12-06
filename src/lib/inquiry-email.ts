import "server-only";
import { after } from "next/server";
import { Resend } from "resend";
import { database } from "@/lib/db";
import { inquiryCopy, inquiryLanguage } from "@/lib/inquiry-copy";

export async function deliverInquiryEmail(id: string) {
  if (process.env.ENABLE_INQUIRY_EMAIL !== "true") return;
  const db = database();
  const stale = new Date(Date.now() - 120_000);
  const claim = await db.emailDelivery.updateMany({
    where: { id, OR: [{ status: { in: ["PENDING", "FAILED"] } }, { status: "SENDING", updatedAt: { lt: stale } }] },
    data: { status: "SENDING", attempts: { increment: 1 }, errorCode: null },
  });
  if (claim.count === 0) return;

  const delivery = await db.emailDelivery.findUniqueOrThrow({ where: { id }, include: { inquiry: true } });
  const { inquiry } = delivery;
  const agency = delivery.kind === "AGENCY";
  const copy = inquiryCopy[inquiryLanguage(inquiry.language)];
  const from = process.env.RESEND_FROM_EMAIL;
  const to = agency ? process.env.CONTACT_EMAIL : inquiry.email;
  const apiKey = process.env.RESEND_API_KEY;
  let result: { status: "SENT" | "FAILED"; providerId?: string; errorCode?: string };
  try {
    if (!from || !to || !apiKey) {
      result = { status: "FAILED", errorCode: "missing_configuration" };
    } else {
      const response = await new Resend(apiKey).emails.send({
        from, to,
        subject: agency ? `New Sri Lanka inquiry ${inquiry.reference}` : `${copy.emailSubject} ${inquiry.reference}`,
        text: agency
          ? `A new inquiry (${inquiry.reference}) is ready for review. Sign in to the dashboard to see the traveler's details.`
          : `${copy.emailIntro} ${inquiry.reference}. ${copy.emailFollowUp}`,
      }, { idempotencyKey: `travel/inquiry/${id}` });
      result = response.data
        ? { status: "SENT", providerId: response.data.id }
        : { status: "FAILED", errorCode: response.error?.name || "delivery_failed" };
    }
  } catch {
    result = { status: "FAILED", errorCode: "provider_unavailable" };
  }
  await db.emailDelivery.updateMany({ where: { id, attempts: delivery.attempts }, data: result });
}

export function scheduleInquiryEmails(ids: string[]) {
  if (process.env.ENABLE_INQUIRY_EMAIL === "true") {
    after(async () => {
      await Promise.allSettled(ids.map(deliverInquiryEmail));
    });
  }
}
