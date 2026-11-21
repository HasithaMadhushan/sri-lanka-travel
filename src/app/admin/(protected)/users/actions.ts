"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { Role } from "@/generated/prisma/enums";
import { requireStaff } from "@/lib/auth";
import { database } from "@/lib/db";
import { hashPassword } from "@/lib/password";

const route = "/admin/users";

export async function createDashboardUser(form: FormData) {
  const actor = await requireStaff(true);
  const parsed = z.object({
    name: z.string().trim().min(2).max(120),
    email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
    role: z.enum(Role),
    password: z.string().min(16).max(128),
  }).safeParse(Object.fromEntries(form));
  if (!parsed.success) redirect(`${route}?result=invalid`);

  const { password, ...fields } = parsed.data;
  const passwordHash = await hashPassword(password);
  const db = database();
  try {
    const created = await db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${actor.id} FOR UPDATE`;
      const allowed = await tx.user.findFirst({ where: { id: actor.id, role: "ADMIN", active: true }, select: { id: true } });
      if (!allowed) return false;
      const user = await tx.user.create({ data: { ...fields, passwordHash } });
      await tx.activityLog.create({ data: { actorId: actor.id, entity: "User", entityId: user.id, action: "Created dashboard account" } });
      return true;
    });
    if (!created) redirect("/admin");
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") redirect(`${route}?result=duplicate`);
    throw error;
  }

  redirect(`${route}?result=created`);
}

export async function changeDashboardAccess(form: FormData) {
  const actor = await requireStaff(true);
  const parsed = z.object({
    id: z.string().regex(/^[a-z0-9]{1,80}$/),
    role: z.enum(Role),
    active: z.enum(["yes", "no"]).transform((value) => value === "yes"),
  }).safeParse(Object.fromEntries(form));
  if (!parsed.success) redirect(`${route}?result=invalid`);
  const { id, role, active } = parsed.data;
  if (id === actor.id) redirect(`${route}?result=self`);

  const result = await database().$transaction(async (tx) => {
    // Serialize changes to account access and recheck the actor after acquiring the lock.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(598411208)`;
    const allowed = await tx.user.findFirst({ where: { id: actor.id, role: "ADMIN", active: true }, select: { id: true } });
    if (!allowed) return "unauthorized";
    const user = await tx.user.findUnique({ where: { id }, select: { active: true, role: true } });
    if (!user) return "missing";
    if (user.active === active && user.role === role) return "unchanged";

    await tx.user.update({ where: { id }, data: { role, active, sessionVersion: { increment: 1 } } });
    await tx.activityLog.create({ data: { actorId: actor.id, entity: "User", entityId: id, action: "Changed dashboard account access" } });
    return "updated";
  });

  if (result === "unauthorized") redirect("/admin");
  redirect(`${route}?result=${result}`);
}
