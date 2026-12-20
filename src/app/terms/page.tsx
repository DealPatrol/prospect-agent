import type { Metadata } from "next";

import { brand } from "@/config/brand";
import { MarketingShell } from "@/components/marketing/chrome";

export const metadata: Metadata = {
  alternates: { canonical: "/terms" },
  title: "Terms",
  description: `Terms for using ${brand.name}.`,
};

export default function TermsPage() {
  return (
    <MarketingShell>
      <article className="mx-auto grid max-w-3xl gap-5 px-5 py-14 leading-8">
        <h1 className="display text-5xl">Terms</h1>
        <p>
          {brand.name} is a workspace for writing outreach you send yourself. By using it you agree to these
          terms.
        </p>
        <h2 className="font-serif text-2xl">Your account and your lists</h2>
        <p>
          You are responsible for the prospect data you upload and for having a lawful basis to contact those
          people. You send every message from your own account. {brand.name} does not send LinkedIn
          connections, InMails, or emails for you.
        </p>
        <h2 className="font-serif text-2xl">LinkedIn</h2>
        <p>
          Do not use this product to scrape LinkedIn, to log in as you, or to automate clicks, visits, or
          messages. The product is built not to do those things, because they violate LinkedIn&apos;s terms.
          Profile URLs are only links you open.
        </p>
        <h2 className="font-serif text-2xl">Marketplaces</h2>
        <p>
          Gig Bids drafts proposals for Upwork, Thumbtack, Angi, and similar sites. You copy the draft and
          submit it yourself. The product does not log in to those sites, does not scrape behind a login, and
          does not submit, bid, or message for you. Those sites forbid automated bidding.
        </p>
        <h2 className="font-serif text-2xl">Public websites</h2>
        <p>
          Enrichment fetches public company pages you supply. Do not point it at private networks, login
          walls, or pages you are not allowed to read.
        </p>
        <h2 className="font-serif text-2xl">Drafts</h2>
        <p>
          Message drafts can be wrong. Read them before you send. You are responsible for what you copy onto
          LinkedIn or into email.
        </p>
        <h2 className="font-serif text-2xl">Pricing</h2>
        <p>
          Starter at $29/mo and Pro at $79/mo are displayed so you can see the planned offer. The waitlist
          does not create a Stripe subscription and does not charge a card. Limits shown on the pricing
          cards are not enforced during this preview. The workspace includes the full product.
        </p>
        <h2 className="font-serif text-2xl">The service</h2>
        <p>
          The workspace is provided as available. {brand.owner} may change or withdraw the preview. These
          terms are governed by the laws of the State of Alabama, without regard to conflict-of-law rules.
        </p>
      </article>
    </MarketingShell>
  );
}
