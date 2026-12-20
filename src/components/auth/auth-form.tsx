"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { brand } from "@/config/brand";
import type { AppStatus } from "@/lib/types";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const [status, setStatus] = useState<AppStatus | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const router = useRouter();

  useEffect(() => {
    let cancel = false;
    fetch("/api/status")
      .then((response) => response.json())
      .then((data: AppStatus) => {
        if (!cancel) setStatus(data);
      })
      .catch(() => {
        if (!cancel) setError("Could not reach the app.");
      });
    return () => {
      cancel = true;
    };
  }, []);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    const response = await fetch(mode === "login" ? "/api/auth/login" : "/api/auth/signup", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });
    const data = (await response.json()) as { error?: string };
    setPending(false);
    if (!response.ok) {
      setError(data.error || "Could not continue.");
      return;
    }
    router.push("/workspace");
  }

  return (
    <div className="mx-auto grid w-full max-w-md gap-5 px-5 py-16">
      <Link href="/" className="font-serif text-2xl">
        {brand.name}
      </Link>
      <div>
        <h1 className="display text-4xl">{mode === "login" ? "Sign in" : "Create an account"}</h1>
        <p className="mt-2 text-sm text-ink-soft">
          {mode === "login" ? "Welcome back. Your prospects and drafts are waiting." : "Keep your prospects and drafts on any device."}
        </p>
      </div>
      {status?.persistence === "local" ? (
        <div className="card p-4 text-sm leading-6">
          <p>Accounts are not open yet. You don&apos;t need one: the full workspace runs free and saves in this browser.</p>
          <Link href="/workspace" className="btn btn-clay mt-3">
            Start free, no account
          </Link>
        </div>
      ) : null}
      {status?.user ? (
        <p className="text-sm">
          Signed in as {status.user.email}. <Link href="/workspace" className="underline">Go to the workspace</Link>
        </p>
      ) : null}
      <form onSubmit={onSubmit} className="grid gap-3">
        {mode === "signup" ? (
          <label className="grid gap-1 text-sm font-semibold">
            Name
            <input className="field font-normal" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} required />
          </label>
        ) : null}
        <label className="grid gap-1 text-sm font-semibold">
          Email
          <input className="field font-normal" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          Password
          <input
            className="field font-normal"
            type="password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            minLength={8}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </label>
        {error ? <p className="text-sm text-clay-deep">{error}</p> : null}
        <button className="btn btn-primary" type="submit" disabled={pending || status?.persistence === "local"}>
          {pending ? "Working…" : mode === "login" ? "Sign in" : "Create account"}
        </button>
      </form>
      <p className="text-sm text-ink-soft">
        {mode === "login" ? (
          <>
            New here? <Link href="/signup" className="underline">Create an account</Link>
          </>
        ) : (
          <>
            Already have an account? <Link href="/login" className="underline">Sign in</Link>
          </>
        )}
      </p>
    </div>
  );
}
