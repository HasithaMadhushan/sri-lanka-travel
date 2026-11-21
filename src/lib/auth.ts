import "server-only";
import { createHmac } from "node:crypto";
import { getServerSession, type NextAuthOptions } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { z } from "zod";
import { database } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { allowRequest } from "@/lib/rate-limit";
import { demoEnabled } from "@/lib/preview";

declare module "next-auth" {
  interface Session {
    subject?: string;
    credentialVersion?: string;
  }
}

function credentialVersion(passwordHash: string, version: number) {
  return createHmac("sha256", process.env.AUTH_SECRET!).update(`${version}:${passwordHash}`).digest("hex");
}

export const authOptions: NextAuthOptions = {
  secret: process.env.AUTH_SECRET,
  useSecureCookies: (process.env.AUTH_URL || process.env.NEXTAUTH_URL || "").startsWith("https://") || Boolean(process.env.VERCEL),
  session: { strategy: "jwt", maxAge: 8 * 60 * 60 },
  pages: { signIn: "/admin/sign-in" },
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, request) {
        if (demoEnabled()) return null;
        const parsed = z.object({ email: z.email().trim().toLowerCase().max(254), password: z.string().min(1).max(128) }).safeParse(credentials);
        if (!parsed.success) return null;
        const ip = process.env.VERCEL ? request.headers?.["x-vercel-forwarded-for"] : "local";
        const { email, password } = parsed.data;
        if (!(await allowRequest(`auth:ip:${ip || "unknown"}`, 30, 15))
          || !(await allowRequest(`auth:email:${email}`, 10, 15))) return null;
        const user = await database().user.findUnique({ where: { email } });
        const valid = await verifyPassword(password, user?.passwordHash);
        if (!valid || !user?.active) return null;
        return { id: user.id, email: user.email, name: user.name, credentialVersion: credentialVersion(user.passwordHash, user.sessionVersion) };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user && "credentialVersion" in user) token.credentialVersion = user.credentialVersion;
      return token;
    },
    session({ session, token }) {
      return { ...session, subject: token.sub, credentialVersion: typeof token.credentialVersion === "string" ? token.credentialVersion : undefined };
    },
  },
};

export async function authorizedUser() {
  await connection();
  const session = await getServerSession(authOptions);
  if (!session?.subject || !session.credentialVersion) return null;
  const user = await database().user.findFirst({
    where: { id: session.subject, active: true },
    select: { id: true, name: true, email: true, role: true, passwordHash: true, sessionVersion: true },
  });
  if (!user || credentialVersion(user.passwordHash, user.sessionVersion) !== session.credentialVersion) return null;
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

export async function requireStaff(adminOnly = false) {
  if (demoEnabled()) notFound();
  const user = await authorizedUser();
  if (!user) redirect("/admin/sign-in");
  if (adminOnly && user.role !== "ADMIN") redirect("/admin");
  return user;
}
