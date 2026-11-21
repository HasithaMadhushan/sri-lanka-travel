import "dotenv/config";
import { z } from "zod";
import { database } from "../src/lib/db";
import { hashPassword } from "../src/lib/password";

async function main() {
  const admin = z.object({
    name: z.string().trim().min(2).max(120),
    email: z.email().trim().toLowerCase(),
    password: z.string().min(16).max(128),
  }).safeParse({ name: process.env.ADMIN_NAME, email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD });

  if (!admin.success) throw new Error("Set ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD of at least 16 characters.");
  const db = database();
  try {
    await db.user.create({
      data: { name: admin.data.name, email: admin.data.email, passwordHash: await hashPassword(admin.data.password), role: "ADMIN" },
    });
    console.log("Administrator provisioned.");
  } finally {
    await db.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error && error.message.startsWith("Set ADMIN") ? error.message : "Administrator provisioning failed.");
  process.exitCode = 1;
});
