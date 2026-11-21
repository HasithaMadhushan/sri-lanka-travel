"use client";

import { signOut } from "next-auth/react";

export function SignOutButton() {
  return <button type="button" onClick={() => void signOut({ callbackUrl: "/admin/sign-in" })}>Sign out</button>;
}
