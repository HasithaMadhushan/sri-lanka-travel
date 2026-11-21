import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalDatabase = globalThis as typeof globalThis & { travelDatabase?: PrismaClient };

export function database() {
  if (globalDatabase.travelDatabase) return globalDatabase.travelDatabase;
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is missing");
  const adapter = new PrismaPg({ connectionString, max: 5, connectionTimeoutMillis: 5000 });
  globalDatabase.travelDatabase = new PrismaClient({ adapter });
  return globalDatabase.travelDatabase;
}
