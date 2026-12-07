"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: form.get("email"), password: form.get("password") }) });
      const result = await response.json();
      if (!response.ok) { setError(result.error ?? "Sign-in failed."); return; }
      router.push("/");
    } catch { setError("Could not reach the CMS sign-in service."); }
    finally { setBusy(false); }
  }
  return <main className="login-wrap"><form className="login-card" onSubmit={signIn}>
    <div className="brand-mark">SDG</div><p className="eyebrow">SKINDRUG GIST · PRIVATE WORKSPACE</p><h1>Welcome back.</h1>
    <p>Sign in to manage client consultations, vendor applications, and shop listings.</p>
    <label>Admin email<input autoComplete="username" name="email" required type="email" /></label>
    <label>Password<input autoComplete="current-password" name="password" required type="password" /></label>
    {error && <p className="error" role="alert">{error}</p>}
    <button disabled={busy} type="submit">{busy ? "Signing in…" : "Sign in to CMS"}</button>
    <small>Admin access is restricted to the configured brand admin account.</small>
  </form></main>;
}
