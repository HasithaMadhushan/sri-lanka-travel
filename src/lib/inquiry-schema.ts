import { z } from "zod";
import { guideTranslationLanguages } from "@/lib/guide-languages";

export function sriLankanDate(now = new Date()) {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Colombo" }).format(now);
}

export const travelStyles = [
  "Tailor-made", "Culture", "Wildlife", "Beach", "Adventure", "Luxury", "Honeymoon",
] as const;

const slug = z.union([z.literal(""), z.string().max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)]);

export const inquirySchema = z.object({
  name: z.string().trim().min(2, "Enter your full name.").max(120),
  email: z.email("Enter a valid email address.").trim().toLowerCase().max(254),
  phone: z.string().trim().regex(/^\+?[\d ().-]{7,30}$/, "Enter a telephone number with its country code."),
  country: z.string().trim().min(2, "Enter your country.").max(100),
  language: z.enum(["en", ...guideTranslationLanguages]).optional(),
  preferredPlace: z.string().trim().min(2, "Choose a destination or enter Flexible.").max(120),
  arrival: z.iso.date(),
  departure: z.iso.date(),
  adults: z.number().int().min(1).max(50),
  children: z.number().int().min(0).max(50),
  style: z.enum(travelStyles),
  budget: z.string().trim().max(100),
  message: z.string().trim().max(3000),
  destination: slug,
  tour: slug,
  experience: slug,
  website: z.string().max(0, "Unable to accept this submission."),
}).superRefine((value, context) => {
  if (value.arrival < sriLankanDate()) {
    context.addIssue({ code: "custom", path: ["arrival"], message: "Choose a date today or later." });
  }
  if (value.departure <= value.arrival) {
    context.addIssue({ code: "custom", path: ["departure"], message: "Departure must be after arrival." });
  }
  if (value.adults + value.children > 50) {
    context.addIssue({ code: "custom", path: ["children"], message: "Enter up to 50 travelers." });
  }
});

export type InquiryInput = z.infer<typeof inquirySchema>;
