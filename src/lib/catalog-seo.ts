import { z } from "zod";

export const catalogSeoSchema = z.object({
  title: z.string().optional(),
  description: z.string().optional(),
  canonical: z.union([z.literal(""), z.url()]).optional(),
  image: z.string().optional(),
  socialTitle: z.string().optional(),
  socialDescription: z.string().optional(),
});
