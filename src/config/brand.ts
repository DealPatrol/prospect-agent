/**
 * Product name and public copy live here. Rename the product in this file.
 */
export const brand = {
  name: "Prospect Agent",
  shortName: "Prospect",
  tagline: "Get new customers without cold calling",
  promise:
    "Find businesses that fit your offer, get a short message written in your voice, and send it yourself. No phone calls, no scripts, no bots on your accounts.",
  description:
    "Prospect Agent reads a business's public website, writes a short intro note and follow-ups in your voice, and tracks who replied. No cold calls: you copy the message and send it yourself.",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "",
  owner: "Cole Collins",
  offers: [
    {
      name: "Front Porch Growth",
      detail:
        "AI receptionist and local visibility for home-service trades in North Alabama",
    },
    {
      name: "BriefRoster",
      detail: "AI agent employees for law firms",
    },
  ],
} as const;

export type OfferPreset = {
  id: string;
  label: string;
  description: string;
  settings: {
    offer: string;
    industry: string;
    title: string;
    location: string;
    companySize: string;
    senderName: string;
  };
};

export const offerPresets: OfferPreset[] = [
  {
    id: "front-porch-growth",
    label: "Front Porch Growth",
    description: brand.offers[0].detail,
    settings: {
      offer:
        "An AI receptionist that answers every call, plus local visibility work, for home-service companies that miss jobs when nobody picks up.",
      industry: "Home services (HVAC, plumbing, electrical, roofing)",
      title: "Owner",
      location: "North Alabama",
      companySize: "5–40 employees",
      senderName: "Cole",
    },
  },
  {
    id: "briefroster",
    label: "BriefRoster",
    description: brand.offers[1].detail,
    settings: {
      offer:
        "AI agent employees that take intake, follow-up, and admin work inside a law firm without adding headcount.",
      industry: "Law firms",
      title: "Managing partner",
      location: "United States",
      companySize: "2–25 attorneys",
      senderName: "Cole",
    },
  },
];

export const plans = [
  {
    id: "starter" as const,
    name: "Starter",
    price: 29,
    blurb: "One offer, a tight list, and a weekly sending habit.",
    features: [
      "1 workspace",
      "ICP, booking link, and pipeline",
      "200 prospects a month",
      "CSV, profile URLs, and public websites",
      "Connection note, opener, and two follow-ups",
    ],
  },
  {
    id: "pro" as const,
    name: "Pro",
    price: 79,
    blurb: "A heavier outbound week and more than one offer.",
    features: [
      "Everything in Starter",
      "1,000 prospects a month",
      "Reply helper with a booking-link insert",
      "Saved offer presets",
      "Priority email support",
    ],
  },
];

export const useCases = [
  {
    title: "Agencies",
    body: "Sell a retainer to owners who already feel the problem. Front Porch Growth is this shape: an AI receptionist and local visibility for trade companies, with notes that name the town.",
  },
  {
    title: "Local service sellers",
    body: "Work a city, not a continent. Paste contractor sites, keep the message about missed calls and booked jobs, and move people across a simple board.",
  },
  {
    title: "Law firm vendors",
    body: "BriefRoster sells AI agent employees to firms. The same desk works for anyone writing to managing partners: short notes, a real offer, and a calendar link.",
  },
  {
    title: "Consultants",
    body: "One ICP, a list you already trust, and drafts you can edit before they leave your keyboard. Useful when you sell your own time and the voice has to sound like you.",
  },
];

export function absoluteUrl(path = "/"): string {
  const base = brand.siteUrl.replace(/\/$/, "");
  if (!path || path === "/") return base;
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}
