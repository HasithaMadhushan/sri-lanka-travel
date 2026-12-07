import "server-only";
import { after } from "next/server";
import { createTransport } from "nodemailer-smtp";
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
  const user = process.env.HOSTINGER_EMAIL_USER;
  const pass = process.env.HOSTINGER_EMAIL_PASSWORD;
  const port = Number(process.env.HOSTINGER_EMAIL_PORT || "465");
  const to = agency ? process.env.CONTACT_EMAIL : inquiry.email;
  let result: { status: "SENT" | "FAILED"; providerId?: string; errorCode?: string };
  try {
    if (!user || !pass || !to || (port !== 465 && port !== 587)) {
      result = { status: "FAILED", errorCode: "missing_configuration" };
    } else {
      const smtp = createTransport({
        host: "smtp.hostinger.com",
        port,
        secure: port === 465,
        requireTLS: port === 587,
        auth: { user, pass },
        connectionTimeout: 10_000,
        greetingTimeout: 10_000,
        socketTimeout: 20_000,
      });
      const response = await smtp.sendMail({
        from: { name: "Sri Lanka Travel", address: user },
        to: { name: "", address: to },
        messageId: `<inquiry-${id}@${user.split("@").at(-1)}>`,
        subject: agency ? `New Sri Lanka inquiry ${inquiry.reference}` : `${copy.emailSubject} ${inquiry.reference}`,
        text: agency
          ? `A new inquiry (${inquiry.reference}) is ready for review. Sign in to the dashboard to see the traveler's details.`
          : `${copy.emailIntro} ${inquiry.reference}. ${copy.emailFollowUp}`,
      });
      result = response.accepted.length
        ? { status: "SENT", providerId: response.messageId }
        : { status: "FAILED", errorCode: "delivery_failed" };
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
