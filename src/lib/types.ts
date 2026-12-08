export const STAGES = [
  "new",
  "contacted",
  "replied",
  "meeting_booked",
  "not_interested",
] as const;

export type Stage = (typeof STAGES)[number];

export const SOURCES = ["csv", "linkedin_url", "website", "manual"] as const;

export type ProspectSource = (typeof SOURCES)[number];

export type EnrichmentMethod = "page" | "ai" | "url_only" | "skipped";

export type Enrichment = {
  businessName: string;
  whatTheyDo: string;
  location: string;
  signals: string[];
  sourceUrl: string;
  method: EnrichmentMethod;
  note: string;
  fetchedAt: string;
};

export type DraftMethod = "ai" | "template";

export type OutreachMessages = {
  connectionNote: string;
  firstMessage: string;
  followUp1: string;
  followUp2: string;
  method: DraftMethod;
  notice: string;
  generatedAt: string;
};

export type Prospect = {
  id: string;
  name: string;
  title: string;
  company: string;
  website: string;
  linkedinUrl: string;
  location: string;
  email: string;
  source: ProspectSource;
  stage: Stage;
  enrichment: Enrichment | null;
  messages: OutreachMessages | null;
  lastReply: string;
  suggestedReply: string;
  createdAt: string;
  updatedAt: string;
};

export type Settings = {
  offer: string;
  industry: string;
  title: string;
  location: string;
  companySize: string;
  bookingUrl: string;
  senderName: string;
};

export type DraftProspect = {
  name: string;
  title: string;
  company: string;
  website: string;
  linkedinUrl: string;
  location: string;
  email: string;
  source: ProspectSource;
};

export type PublicUser = {
  id: string;
  email: string;
  name: string;
};

export type AppStatus = {
  persistence: "database" | "local";
  aiConfigured: boolean;
  user: PublicUser | null;
};
