"use client";

import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export default function SignInPage() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const fields = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    try {
      const result = await signIn("credentials", {
        email: fields.get("email"), password: fields.get("password"),
        redirect: false, callbackUrl: "/admin",
      });
      if (result?.ok && !result.error) {
        router.replace("/admin");
        return;
      }
      setError("Sign-in failed. Check your details or try again later.");
    } catch {
      setError("Sign-in is temporarily unavailable.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main style={{ maxWidth: "28rem", padding: "4rem 1.5rem", margin: "auto" }}>
      <h1>Admin sign in</h1>
      <form onSubmit={submit} style={{ display: "grid", gap: "1rem" }}>
        <label>Email <input required type="email" name="email" autoComplete="username" /></label>
        <label>Password <input required type="password" name="password" autoComplete="current-password" /></label>
        {error && <p role="alert">{error}</p>}
        <button disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
      </form>
    </main>
  );
}
