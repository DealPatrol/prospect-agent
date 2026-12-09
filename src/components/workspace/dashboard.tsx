"use client";

import Link from "next/link";

import { STAGE_META } from "@/lib/constants";

import { useWorkspace } from "./workspace-provider";

export function Dashboard() {
  const { prospects, settings, status } = useWorkspace();
  const counts = Object.fromEntries(STAGE_META.map((stage) => [stage.id, 0])) as Record<string, number>;
  for (const prospect of prospects) counts[prospect.stage] += 1;
  const icpReady = Boolean(settings.offer && settings.industry && settings.title);

  return (
    <div className="grid gap-6">
      <div>
        <p className="eyebrow">Desk</p>
        <h1 className="display mt-2 text-4xl">
          {status?.user ? `${status.user.name.split(" ")[0]}'s queue` : "Your queue"}
        </h1>
        <p className="mt-2 max-w-2xl text-ink-soft">
          Find the people, read the draft, copy it, and mark it sent. The board keeps the rest.
        </p>
        <Link href="/workspace/gig-bids" className="btn btn-line mt-4">
          Draft a gig proposal
        </Link>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {STAGE_META.map((stage) => (
          <Link key={stage.id} href="/workspace/pipeline" className="card p-4 hover:border-ink">
            <p className="text-sm text-ink-soft">{stage.label}</p>
            <p className="font-serif text-3xl">{counts[stage.id]}</p>
          </Link>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="font-serif text-2xl">Setup</h2>
          <ul className="mt-3 grid gap-2 text-sm">
            <li>{icpReady ? "ICP is filled in." : "ICP still needs an offer, industry, and title."}</li>
            <li>{settings.bookingUrl ? "Booking link is ready to insert." : "No booking link yet."}</li>
            <li>{settings.senderName ? `Drafts will sound like ${settings.senderName}.` : "Add the name you send as."}</li>
          </ul>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/workspace/icp" className="btn btn-primary">
              Edit ICP
            </Link>
            <Link href="/workspace/settings" className="btn btn-line">
              Booking link
            </Link>
          </div>
        </section>
        <section className="card p-5">
          <h2 className="font-serif text-2xl">Latest prospects</h2>
          {prospects.length === 0 ? (
            <p className="mt-3 text-sm text-ink-soft">No one on the desk yet.</p>
          ) : (
            <ul className="mt-3 grid gap-2">
              {prospects.slice(0, 5).map((prospect) => (
                <li key={prospect.id}>
                  <Link href={`/workspace/prospects/${prospect.id}`} className="font-semibold hover:underline">
                    {prospect.name || prospect.company || "Untitled prospect"}
                  </Link>
                  <span className="text-sm text-ink-soft"> · {prospect.company || "No company"}</span>
                </li>
              ))}
            </ul>
          )}
          <Link href="/workspace/prospects" className="btn btn-clay mt-4">
            Add prospects
          </Link>
        </section>
      </div>
    </div>
  );
}
