import { createHmac } from "node:crypto";
import { database } from "@/lib/db";

export async function allowRequest(subject: string, limit: number, windowMinutes: number) {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET is missing");
  const duration = windowMinutes * 60_000;
  const now = new Date();
  const expiresAt = new Date(now.getTime() + duration);
  const key = createHmac("sha256", secret).update(subject).digest("hex");
  const db = database();

  const [result] = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimit" ("key", "count", "expiresAt") VALUES (${key}, 1, ${expiresAt})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimit"."expiresAt" <= ${now} THEN 1
                     ELSE LEAST("RateLimit"."count" + 1, ${limit + 1}::integer) END,
      "expiresAt" = CASE WHEN "RateLimit"."expiresAt" <= ${now} THEN ${expiresAt}
                         ELSE "RateLimit"."expiresAt" END
    RETURNING "count"`;
  return result.count <= limit;
}
