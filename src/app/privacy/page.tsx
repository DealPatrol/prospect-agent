import type { Metadata } from "next";

import { brand } from "@/config/brand";
import { MarketingShell } from "@/components/marketing/chrome";

export const metadata: Metadata = {
  title: "Privacy",
  description: `How ${brand.name} handles account data, prospect lists, and public web pages.`,
};

export default function PrivacyPage() {
  const contact = brand.supportEmail
    ? `Email ${brand.supportEmail}.`
    : "Use the waitlist form on the homepage and include the word privacy.";

  return (
    <MarketingShell>
      <article className="mx-auto grid max-w-3xl gap-5 px-5 py-14 leading-8">
        <h1 className="display text-5xl">Privacy</h1>
        <p>
          {brand.name} is operated by {brand.owner}. This page describes what the product stores and what it
          refuses to collect.
        </p>
        <h2 className="font-serif text-2xl">What you give us</h2>
        <p>
          If a database is configured, an account stores your name, email, and a hashed password. The
          workspace stores your offer, ideal customer, booking link, prospect rows you paste or upload, the
          public-page summary, and the message drafts. The waitlist stores an email and a plan name. No card
          is collected, because this preview does not charge anyone.
        </p>
        <h2 className="font-serif text-2xl">What stays in the browser</h2>
        <p>
          Without DATABASE_URL, the same workspace is saved in localStorage on your device. It is not sent to
          a database. Clearing site data removes it.
        </p>
        <h2 className="font-serif text-2xl">Public pages</h2>
        <p>
          When you add a company website, the server fetches that public page and extracts the business name,
          a short description, a location, and a few signals. LinkedIn profile URLs are stored so you can open
          them. They are not requested. {brand.name} does not log in to LinkedIn and does not automate your
          account.
        </p>
        <h2 className="font-serif text-2xl">AI</h2>
        <p>
          When AI_GATEWAY_API_KEY or a Vercel OIDC token is present, drafts are generated through the Vercel
          AI Gateway. The prompt includes your ICP and the public-page summary, not your password. Without a
          key, drafts are templates and the product says so.
        </p>
        <h2 className="font-serif text-2xl">Selling data</h2>
        <p>Prospect lists and account data are not sold.</p>
        <h2 className="font-serif text-2xl">Contact</h2>
        <p>{contact}</p>
      </article>
    </MarketingShell>
  );
}
