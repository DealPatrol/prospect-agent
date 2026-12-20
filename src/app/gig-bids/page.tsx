import type { Metadata } from "next";
import Link from "next/link";

import { MarketingShell } from "@/components/marketing/chrome";
import { WaitlistForm } from "@/components/marketing/waitlist-form";
import { absoluteUrl, brand, plans } from "@/config/brand";

const description =
  "AI writes your Upwork, Thumbtack and Angi proposals in your voice, and you hit send.";

const features: Record<(typeof plans)[number]["id"], string[]> = {
  starter: [
    "Voice profile: skills, rate, portfolio links, and tone",
    "Paste a job and get a fit score with reasons",
    "A proposal with a hook, proof, one question, and a next step",
    "A suggested bid taken from your rate and the posted budget",
    "Copy it, open the job, and send it yourself",
  ],
  pro: [
    "Everything in Starter",
    "Answers for screening questions found in the post",
    "On-demand check of a public RSS or Atom feed",
    "Draft history with the rest of your workspace",
    "Length caps for Upwork, Thumbtack, and Angi",
  ],
};

const steps = [
  {
    n: "01",
    title: "Save your voice",
    body: "Skills, the rate you actually charge, portfolio links, two or three proposals that won, and the tone you use when you write.",
  },
  {
    n: "02",
    title: "Paste the job",
    body: "The post itself is the path that works. A public URL is read only when the page is public. A login wall stops the fetch.",
  },
  {
    n: "03",
    title: "Read the draft",
    body: "A fit score with reasons, a proposal in your voice, screening answers when the post asks questions, and a bid that does not invent a number.",
  },
  {
    n: "04",
    title: "You hit send",
    body: "Copy the proposal, open the job, and submit it on your own account. The product never clicks for you.",
  },
];

export const metadata: Metadata = {
  title: "Gig Bids: AI proposal writer for Upwork, Thumbtack and Angi",
  description,
  alternates: { canonical: "/gig-bids" },
  openGraph: {
    title: "Gig Bids: AI proposal writer for Upwork, Thumbtack and Angi",
    description,
    url: absoluteUrl("/gig-bids"),
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: `${brand.name} Gig Bids`,
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  description,
  offers: plans.map((plan) => ({
    "@type": "Offer",
    name: plan.name,
    price: String(plan.price),
    priceCurrency: "USD",
    description: plan.blurb,
  })),
  url: absoluteUrl("/gig-bids"),
};

export default function GigBidsPage() {
  return (
    <MarketingShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <section className="mx-auto grid max-w-6xl gap-10 px-5 py-16 lg:grid-cols-[1.15fr_0.85fr] lg:py-24">
        <div>
          <p className="stamp">Draft only. No auto-bidding.</p>
          <h1 className="display mt-5 max-w-3xl text-5xl text-ink md:text-6xl">{description}</h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-ink-soft">
            Paste a job. Gig Bids scores the fit, drafts the proposal from the skills, rate, and wins you
            saved, and suggests a bid. You copy it onto Upwork, Thumbtack, or Angi and submit it yourself.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/workspace/gig-bids" className="btn btn-clay">
              Open Gig Bids
            </Link>
            <Link href="#pricing" className="btn btn-line">
              See pricing
            </Link>
          </div>
        </div>
        <aside className="card relative overflow-hidden p-5 sm:p-6" aria-label="Example proposal">
          <div className="absolute inset-y-0 left-0 w-1.5 bg-pine" />
          <p className="text-xs font-bold tracking-[0.16em] text-ink-soft uppercase">Example draft</p>
          <p className="mt-3 font-serif text-2xl">Next.js marketing site</p>
          <p className="text-sm text-ink-soft">Fit 78/100 · illustration only</p>
          <p className="mt-4 text-sm leading-6">
            I can take the Next.js rebuild. A past proposal covered a Postgres-backed marketing site with a
            fixed scope. One question before I scope it: what does the first version need to include? If that
            matches, reply with the deadline and I will send a short plan.
          </p>
          <p className="mt-3 text-xs text-ink-soft">Suggested bid uses the rate on the voice profile.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="btn btn-primary pointer-events-none">Copy proposal</span>
            <span className="btn btn-line pointer-events-none">Open job</span>
          </div>
          <p className="mt-4 text-xs text-ink-soft">
            Illustration only. Not a customer and not a result. You open the job and send.
          </p>
        </aside>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-4">
        <h2 className="display text-4xl">How it works</h2>
        <ol className="mt-8 grid gap-4 md:grid-cols-2">
          {steps.map((step) => (
            <li key={step.n} className="card p-5">
              <p className="font-serif text-clay">{step.n}</p>
              <h3 className="mt-2 text-xl font-semibold">{step.title}</h3>
              <p className="mt-2 text-ink-soft">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-10">
        <div className="rounded-[1.5rem] bg-pine px-6 py-8 text-[#f4faf6] sm:px-10">
          <h2 className="display text-3xl sm:text-4xl">The marketplaces stay in your hands</h2>
          <p className="mt-3 max-w-3xl text-lg leading-8 text-[#d7ebe1]">
            Upwork, Thumbtack, and Angi forbid automated bidding. Gig Bids does not log in, does not scrape
            behind a login, and does not click submit. Upwork&apos;s public RSS search feeds are blocked from
            this server, so paste is the path that works. If you have some other public RSS or Atom URL, you
            can check it on demand. Nothing is polled in the background.
          </p>
        </div>
      </section>

      <section id="pricing" className="mx-auto max-w-6xl px-5 py-12">
        <h2 className="display text-4xl">Pricing</h2>
        <p className="mt-3 max-w-2xl text-ink-soft">
          Display only. Starter is $29/mo and Pro is $79/mo so you can see the offer. Joining the list does
          not start a subscription, and this page does not create Stripe products. The Gig Bids workspace you
          open today includes every feature below.
        </p>
        <div className="mt-8 grid gap-4 lg:grid-cols-2">
          {plans.map((plan) => (
            <article key={plan.id} className={`card p-6 ${plan.id === "pro" ? "ring-2 ring-clay" : ""}`}>
              <p className="text-sm font-bold tracking-wide text-clay-deep uppercase">{plan.name}</p>
              <p className="mt-2 font-serif text-5xl">
                ${plan.price}
                <span className="text-lg text-ink-soft">/mo</span>
              </p>
              <p className="mt-2 text-ink-soft">{plan.blurb}</p>
              <ul className="mt-4 grid gap-2 text-sm">
                {features[plan.id].map((feature) => (
                  <li key={feature}>{feature}</li>
                ))}
              </ul>
              <a href="#waitlist" className="btn btn-clay mt-6">
                Join the {plan.name} waitlist
              </a>
            </article>
          ))}
        </div>
        <div className="mt-8 grid max-w-xl gap-3">
          <WaitlistForm />
          <p className="text-sm text-ink-soft">
            Already sending from the workspace?{" "}
            <Link href="/signup" className="font-semibold text-ink underline">
              Create an account
            </Link>{" "}
            or{" "}
            <Link href="/workspace/gig-bids" className="font-semibold text-ink underline">
              open Gig Bids
            </Link>
            .
          </p>
        </div>
      </section>
    </MarketingShell>
  );
}
