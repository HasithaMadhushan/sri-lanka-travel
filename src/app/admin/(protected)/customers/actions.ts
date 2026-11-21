"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { database } from "@/lib/db";

export async function updateCustomer(form: FormData) {
  const actor = await requireStaff();
  const id = z.string().regex(/^[a-z0-9]{1,80}$/).parse(form.get("id"));
  const path = `/admin/customers/${id}`;
  const parsed = z.object({
    name: z.string().trim().min(2).max(120),
    phone: z.string().trim().regex(/^\+?[\d ().-]{7,30}$/),
    country: z.string().trim().min(2).max(100),
  }).safeParse(Object.fromEntries(form));

  if (!parsed.success) redirect(`${path}?result=invalid`);
  const db = database();
  await db.$transaction([
    db.customer.update({ where: { id }, data: parsed.data }),
    db.activityLog.create({ data: { actorId: actor.id, entity: "Customer", entityId: id, action: "Updated customer details" } }),
  ]);
  redirect(`${path}?result=saved`);
}
