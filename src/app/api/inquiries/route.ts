import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { database } from "@/lib/db";
import { inquirySchema } from "@/lib/inquiry-schema";
import { scheduleInquiryEmails } from "@/lib/inquiry-email";
import { allowRequest } from "@/lib/rate-limit";
import { demoEnabled, previewEnabled } from "@/lib/preview";

const maxBytes = 16_384;

async function readJson(request: Request): Promise<unknown> {
  const reader = request.body?.getReader();
  if (!reader) throw new Error("Missing request body");
  const chunks: Buffer[] = [];
  let length = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > maxBytes) {
        await reader.cancel();
        throw new Error("Request body too large");
      }
      chunks.push(Buffer.from(value));
    }
  } finally {
    reader.releaseLock();
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

export async function POST(request: Request) {
  if (demoEnabled()) return NextResponse.json({ message: "This demo does not accept inquiries." }, { status: 403 });
  const key = z.uuid().safeParse(request.headers.get("idempotency-key"));
  if (!key.success) return NextResponse.json({ message: "Invalid submission key." }, { status: 400 });
  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return NextResponse.json({ message: "Invalid or oversized form submission." }, { status: 400 });
  }
  const requestHash = createHash("sha256").update(JSON.stringify(body)).digest("hex");

  try {
    const db = database();
    const prior = await db.inquiry.findUnique({ where: { idempotencyKey: key.data } });
    if (prior) {
      if (prior.requestHash !== requestHash) {
        return NextResponse.json({ message: "This request key is already in use." }, { status: 409 });
      }
      return NextResponse.json({ reference: prior.reference });
    }

    const parsed = inquirySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { message: "Check the highlighted fields.", fields: z.flattenError(parsed.error).fieldErrors },
        { status: 422 },
      );
    }

    const ip = process.env.VERCEL ? request.headers.get("x-vercel-forwarded-for") : "local";
    const email = parsed.data.email;
    if (!(await allowRequest(`inquiry:ip:${ip || "unknown"}`, 20, 15))
        || !(await allowRequest(`inquiry:email:${email}`, 5, 60))) {
      return NextResponse.json({ message: "Too many submissions. Try again later." }, { status: 429 });
    }

    const { arrival, departure, destination, tour, experience, website, ...details } = parsed.data;
    if (website) return NextResponse.json({ message: "Unable to accept this submission." }, { status: 422 });
    const publicContent = { published: true, archivedAt: null, ...(previewEnabled() ? {} : { sample: false }) };
    const [place, packageRecord, activity] = await Promise.all([
      destination ? db.destination.findFirst({ where: { slug: destination, ...publicContent } }) : null,
      tour ? db.tour.findFirst({ where: { slug: tour, ...publicContent } }) : null,
      experience ? db.experience.findFirst({ where: { slug: experience, ...publicContent } }) : null,
    ]);
    if ((destination && !place) || (tour && !packageRecord) || (experience && !activity)) {
      return NextResponse.json({ message: "The selected trip is unavailable. Open the contact form to plan a custom journey." }, { status: 422 });
    }

    const inquiry = await db.$transaction(async (tx) => {
      const customer = await tx.customer.upsert({
        where: { email }, update: {},
        create: { email, name: details.name, country: details.country, phone: details.phone },
      });
      const deliveryStatus = process.env.ENABLE_INQUIRY_EMAIL === "true" ? "PENDING" : "DISABLED";
      return tx.inquiry.create({
        data: {
          ...details,
          reference: `SL-${randomBytes(10).toString("hex").toUpperCase()}`,
          idempotencyKey: key.data, requestHash, customerId: customer.id,
          arrival: new Date(arrival), departure: new Date(departure),
          destinationId: place?.id, tourId: packageRecord?.id, experienceId: activity?.id,
          deliveries: { create: [{ kind: "AGENCY", status: deliveryStatus }, { kind: "TRAVELER", status: deliveryStatus }] },
        },
        include: { deliveries: { select: { id: true } } },
      });
    }).catch(async (error: unknown) => {
      const existing = await db.inquiry.findUnique({ where: { idempotencyKey: key.data }, include: { deliveries: { select: { id: true } } } });
      if (existing) return existing;
      throw error;
    });

    if (inquiry.requestHash !== requestHash) {
      return NextResponse.json({ message: "This request key is already in use." }, { status: 409 });
    }
    scheduleInquiryEmails(inquiry.deliveries.map(({ id }) => id));
    return NextResponse.json({ reference: inquiry.reference }, { status: 201 });
  } catch {
    return NextResponse.json({ message: "We couldn't save your inquiry right now. Please try again." }, { status: 503 });
  }
}
