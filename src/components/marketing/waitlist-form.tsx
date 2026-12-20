"use client";

import { useState } from "react";

import { plans } from "@/config/brand";
import { WAITLIST_KEY } from "@/lib/constants";

export function WaitlistForm({ defaultPlan = "pro" }: { defaultPlan?: "starter" | "pro" }) {
  const [email, setEmail] = useState("");
  const [plan, setPlan] = useState(defaultPlan);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState<"database" | "browser" | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);
    try {
      const response = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email,
          plan,
          company_website: String(new FormData(event.currentTarget).get("company_website") ?? ""),
        }),
      });
      const data = (await response.json()) as { error?: string; persisted?: "database" | "browser" };
      if (!response.ok) {
        setError(data.error || "Could not join the list.");
        return;
      }
      const existing = JSON.parse(localStorage.getItem(WAITLIST_KEY) || "[]") as unknown[];
      existing.push({ email, plan, at: new Date().toISOString() });
      localStorage.setItem(WAITLIST_KEY, JSON.stringify(existing));
      setDone(data.persisted === "database" ? "database" : "browser");
    } catch {
      setError("Could not join the list.");
    } finally {
      setPending(false);
    }
  }

  if (done) {
    return (
      <div className="card p-6" role="status">
        <p className="font-serif text-2xl">You&apos;re on the list.</p>
        <p className="mt-2 text-ink-soft">
          {done === "database"
            ? "We saved your email with the plan you picked. Nothing was charged."
            : "Thanks. Paid plans are not open yet, so nothing was charged and your email was not stored. Every feature is free in the workspace right now."}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="card grid gap-4 p-6" id="waitlist">
      <div>
        <h3 className="font-serif text-2xl">Join the waitlist</h3>
        <p className="mt-1 text-sm text-ink-soft">
          Pricing on this page is for display. The button does not create a Stripe charge.
        </p>
      </div>
      <label className="grid gap-1 text-sm font-semibold">
        Email
        <input
          className="field font-normal"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@company.com"
        />
      </label>
      <fieldset className="grid gap-2">
        <legend className="text-sm font-semibold">Plan</legend>
        <div className="flex flex-wrap gap-3 text-sm">
          {plans.map((item) => (
            <label key={item.id} className="inline-flex items-center gap-2">
              <input
                type="radio"
                name="plan"
                value={item.id}
                checked={plan === item.id}
                onChange={() => setPlan(item.id)}
              />
              {item.name} ${item.price}/mo
            </label>
          ))}
        </div>
      </fieldset>
      <input
        className="hidden"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        name="company_website"
        defaultValue=""
      />
      {error ? <p className="text-sm text-clay-deep">{error}</p> : null}
      <button className="btn btn-clay w-fit" type="submit" disabled={pending}>
        {pending ? "Saving…" : "Join the waitlist"}
      </button>
    </form>
  );
}
