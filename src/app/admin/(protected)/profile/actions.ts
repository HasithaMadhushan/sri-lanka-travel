"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { database } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/password";
import { allowRequest } from "@/lib/rate-limit";

const profile = "/admin/profile";

export async function updateProfile(form: FormData) {
  const user = await requireStaff();
  const name = z.string().trim().min(2).max(120).safeParse(form.get("name"));
  if (!name.success) redirect(`${profile}?result=invalid-name`);
  await database().user.update({ where: { id: user.id }, data: { name: name.data } });
  redirect(`${profile}?result=profile-saved`);
}

export async function changePassword(form: FormData) {
  const user = await requireStaff();
  const parsed = z.object({
    currentPassword: z.string().min(1).max(128),
    password: z.string().min(16).max(128),
    confirmation: z.string().max(128),
  }).safeParse(Object.fromEntries(form));
  if (!parsed.success || parsed.data.password !== parsed.data.confirmation || parsed.data.password === parsed.data.currentPassword) {
    redirect(`${profile}?result=invalid-password`);
  }
  if (!(await allowRequest(`password-change:${user.id}`, 8, 15))) redirect(`${profile}?result=rate-limited`);

  const db = database();
  const { passwordHash } = await db.user.findUniqueOrThrow({ where: { id: user.id }, select: { passwordHash: true } });
  if (!(await verifyPassword(parsed.data.currentPassword, passwordHash))) redirect(`${profile}?result=current-password`);

  const result = await db.user.updateMany({
    where: { id: user.id, active: true, passwordHash },
    data: { passwordHash: await hashPassword(parsed.data.password) },
  });
  redirect(result.count ? "/admin/sign-in?password=changed" : `${profile}?result=current-password`);
}
