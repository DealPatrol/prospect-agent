import Link from "next/link";

import { brand, plans, useCases } from "@/config/brand";
import { MarketingShell } from "@/components/marketing/chrome";
import { WaitlistForm } from "@/components/marketing/waitlist-form";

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
    q: "What if I have no API key or database yet?",
    a: "The workspace still runs. Without AI_GATEWAY_API_KEY, drafts are templates from your ICP and the public page, and the screen says so. Without DATABASE_URL, the workspace is saved in this browser instead of Neon.",
  },
  {
    q: "Does joining the waitlist charge my card?",
    a: "No. Starter is shown at $29/mo and Pro at $79/mo so you can see the offer. The buttons join a waitlist. This preview does not create Stripe products or take payment. While you wait, the workspace includes the full product.",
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

export default function HomePage() {
  return (
    <MarketingShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <section className="mx-auto grid max-w-6xl items-end gap-12 px-5 py-16 lg:grid-cols-[1.15fr_0.85fr] lg:py-24">
        <div>
          <p className="stamp">No LinkedIn automation</p>
          <h1 className="display mt-5 max-w-3xl text-5xl text-ink md:text-6xl">{brand.tagline}</h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-ink-soft">{brand.description}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/workspace" className="btn btn-clay">
              Open the workspace
            </Link>
            <Link href="#pricing" className="btn btn-line">
              See pricing
            </Link>
          </div>
        </div>
        <aside className="card relative overflow-hidden p-5 sm:p-6" aria-label="Example draft">
          <div className="absolute inset-y-0 left-0 w-1.5 bg-clay" />
          <p className="text-xs font-bold tracking-[0.16em] text-ink-soft uppercase">Example draft</p>
          <p className="mt-3 font-serif text-2xl">Mara Ellison</p>
          <p className="text-sm text-ink-soft">Owner · Ellison Roofing · Huntsville</p>
          <p className="mt-4 text-sm leading-6">
            Hi Mara — I work with owners in home services. Mentions emergency service. An AI receptionist
            that answers when the crew is on a roof.
          </p>
          <p className="mt-3 text-xs text-ink-soft">248 / 300 characters · connection note</p>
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
            an SDR you still operate.
          </p>
        </div>
      </section>

      <section id="pricing" className="mx-auto max-w-6xl px-5 py-12">
        <h2 className="display text-4xl">Pricing</h2>
        <p className="mt-3 max-w-2xl text-ink-soft">
          Display only. Joining the list does not start a subscription. The workspace you open today
          includes every feature, including the reply helper.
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
