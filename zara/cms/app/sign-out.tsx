"use client";

import { useRouter } from "next/navigation";

export default function SignOut() {
  const router = useRouter();
  async function signOut() {
    await fetch("/api/session", { method: "DELETE" });
    router.push("/login");
    router.refresh();
  }
  return <button className="signout" onClick={() => void signOut()} type="button">Sign out</button>;
}
