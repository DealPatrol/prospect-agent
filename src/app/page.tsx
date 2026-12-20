import type { Metadata } from "next";
import Link from "next/link";

import { brand, plans, useCases } from "@/config/brand";
import { MarketingShell } from "@/components/marketing/chrome";
import { WaitlistForm } from "@/components/marketing/waitlist-form";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

const noCallPoints = [
  "Paste a list or a few company websites. No buying lead lists.",
  "Get a short intro note and two follow-ups that sound like you.",
  "Copy, send from your own email or LinkedIn, and track who replied.",
];

const steps = [
  {
    n: "01",
    title: "Describe the offer and the buyer",
    body: "Industry, title, location, company size, and what you actually sell. Presets for Front Porch Growth and BriefRoster are one click.",
  },
  {
    n: "02",
    title: "Bring a list, or public websites",
    body: "Paste a CSV, upload one, or drop in company sites and LinkedIn profile URLs. The app reads public web pages. It never logs in to LinkedIn.",
  },
  {
    n: "03",
    title: "Read the drafts, then send them yourself",
    body: "A connection note under 300 characters, a first message, and two follow-ups. Copy one, or open the profile, and mark it sent.",
  },
  {
    n: "04",
    title: "Move the conversation",
    body: "New, Contacted, Replied, Meeting booked, Not interested. Paste a reply and get a response with your Calendly or Cal.com link.",
  },
];

const faqs = [
  {
    q: "Is this safe for my LinkedIn account?",
    a: `${brand.name} never logs in, never scrapes LinkedIn, and never sends a connection, InMail, or message for you. Those actions would violate LinkedIn's terms. You copy the note or open the profile and hit send on your own account.`,
  },
  {
    q: "Where do the company facts come from?",
    a: "From public pages you provide. The app fetches the company website, then pulls the business name, what they do, location, and a few signals from that page. A LinkedIn URL is stored so you can open it. It is not requested.",
  },
  {
    q: "Do I have to make phone calls?",
    a: "No. Prospect Agent is built for people who would rather write than dial. It finds the angle from a business's own website, writes a short note and follow-ups, and you send them by email or LinkedIn when it suits you. A reply that wants to talk gets your booking link, so the call is one they asked for.",
  },
  {
    q: "Do I need an account or any setup?",
    a: "No. Open the workspace and start. Your offer, prospects, and drafts save in this browser on this device. If AI writing is not switched on, drafts are built from a template using your offer and the public page, and the screen tells you so.",
  },
  {
    q: "Does joining the waitlist charge my card?",
    a: "No. Starter is $29/mo and Pro is $79/mo once paid plans open. The buttons only join the waitlist, and no card is taken. Until then, the workspace includes every feature for free.",
  },
  {
    q: "How does the booking link get into the message?",
    a: "Set a Calendly or Cal.com URL in settings. It is inserted in the first message and the last follow-up, and you can drop it into a suggested reply. Any other https link can be inserted the same way.",
  },
  {
    q: "Who is it for?",
    a: `${brand.owner} uses it for Front Porch Growth and BriefRoster. It also fits agencies, local service sellers, law-firm vendors, and consultants who want the words written and the send button left to them.`,
  },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: brand.name,
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  description: brand.description,
  offers: plans.map((plan) => ({
    "@type": "Offer",
    name: plan.name,
    price: String(plan.price),
    priceCurrency: "USD",
    description: plan.blurb,
  })),
  url: brand.siteUrl,
};

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqs.map((item) => ({
    "@type": "Question",
    name: item.q,
    acceptedAnswer: { "@type": "Answer", text: item.a },
  })),
};

export default function HomePage() {
  return (
    <MarketingShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c") }}
      />
      <section className="mx-auto grid max-w-6xl items-end gap-12 px-5 py-16 lg:grid-cols-[1.15fr_0.85fr] lg:py-24">
        <div>
          <p className="stamp">No cold calls · No bots on your accounts</p>
          <h1 className="display mt-5 max-w-3xl text-5xl text-ink md:text-6xl">{brand.tagline}</h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-ink-soft">{brand.promise}</p>
          <ul className="mt-6 grid max-w-xl gap-2 text-base">
            {noCallPoints.map((point) => (
              <li key={point} className="flex gap-3">
                <span aria-hidden className="mt-1 font-bold text-clay">✓</span>
                <span>{point}</span>
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="/workspace" className="btn btn-clay text-base">
              Start free, no signup
            </Link>
            <Link href="#how" className="btn btn-line">
              See how it works
            </Link>
          </div>
          <p className="mt-3 text-sm text-ink-soft">Runs in your browser. No card, no account, no cold calls.</p>
        </div>
        <aside className="card relative overflow-hidden p-5 sm:p-6" aria-label="Example draft">
          <div className="absolute inset-y-0 left-0 w-1.5 bg-clay" />
          <p className="text-xs font-bold tracking-[0.16em] text-ink-soft uppercase">Example draft</p>
          <p className="mt-3 font-serif text-2xl">Mara Ellison</p>
          <p className="text-sm text-ink-soft">Owner · Ellison Roofing · Huntsville</p>
          <p className="mt-4 text-sm leading-6">
            Hi Mara, saw Ellison Roofing does emergency calls around Huntsville. When the crew is up on a roof, who answers the phone? I set up AI receptionists that book those jobs. Open to a quick look?
          </p>
          <p className="mt-3 text-xs text-ink-soft">192 / 300 characters · connection note</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="btn btn-primary pointer-events-none">Copy note</span>
            <span className="btn btn-line pointer-events-none">Open profile</span>
          </div>
          <p className="mt-4 text-xs text-ink-soft">
            Illustration only. You open the profile and send. The product does not click for you.
          </p>
        </aside>
      </section>

      <section id="how" className="mx-auto max-w-6xl px-5 py-8">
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

      <section id="uses" className="mx-auto max-w-6xl px-5 py-12">
        <h2 className="display text-4xl">Use cases</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {useCases.map((item) => (
            <article key={item.title} className="card p-5">
              <h3 className="font-serif text-2xl">{item.title}</h3>
              <p className="mt-2 leading-7 text-ink-soft">{item.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-8">
        <div className="rounded-[1.5rem] bg-pine px-6 py-8 text-[#f4faf6] sm:px-10">
          <h2 className="display text-3xl sm:text-4xl">Safe for your LinkedIn account</h2>
          <p className="mt-3 max-w-3xl text-lg leading-8 text-[#d7ebe1]">
            {brand.name} does not log in, scrape, connect, or message. It reads public company websites
            you give it, writes the words, and leaves the send button to you. That is the whole point of
            an assistant you still drive.
          </p>
        </div>
      </section>

      <section id="pricing" className="mx-auto max-w-6xl px-5 py-12">
        <h2 className="display text-4xl">Pricing</h2>
        <p className="mt-3 max-w-2xl text-ink-soft">
          Paid plans are not open yet. Joining the waitlist takes no card. The workspace you open today
          includes every feature for free, including the reply helper.
        </p>
        <div className="mt-8 grid gap-4 lg:grid-cols-2">
          {plans.map((plan) => (
            <article
              key={plan.id}
              className={`card p-6 ${plan.id === "pro" ? "ring-2 ring-clay" : ""}`}
            >
              <p className="text-sm font-bold tracking-wide text-clay-deep uppercase">{plan.name}</p>
              <p className="mt-2 font-serif text-5xl">
                ${plan.price}
                <span className="text-lg text-ink-soft">/mo</span>
              </p>
              <p className="mt-2 text-ink-soft">{plan.blurb}</p>
              <ul className="mt-4 grid gap-2 text-sm">
                {plan.features.map((feature) => (
                  <li key={feature}>{feature}</li>
                ))}
              </ul>
              <a href="#waitlist" className="btn btn-clay mt-6">
                Join the {plan.name} waitlist
              </a>
            </article>
          ))}
        </div>
        <div className="mt-8 max-w-xl">
          <WaitlistForm />
        </div>
      </section>

      <section id="faq" className="mx-auto max-w-3xl px-5 py-12">
        <h2 className="display text-4xl">FAQ</h2>
        <div className="mt-6 grid gap-3">
          {faqs.map((item) => (
            <details key={item.q} className="card p-4">
              <summary className="cursor-pointer font-semibold">{item.q}</summary>
              <p className="mt-3 leading-7 text-ink-soft">{item.a}</p>
            </details>
          ))}
        </div>
      </section>
    </MarketingShell>
  );
}
