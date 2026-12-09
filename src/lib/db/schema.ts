import { index, integer, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";

import type { ScreeningAnswer } from "../gigs/profile";
import type { Enrichment, OutreachMessages } from "../types";

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (table) => [index("sessions_user_id_idx").on(table.userId)],
);

export const workspaces = pgTable("workspaces", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  offer: text("offer").notNull().default(""),
  industry: text("industry").notNull().default(""),
  title: text("title").notNull().default(""),
  location: text("location").notNull().default(""),
  companySize: text("company_size").notNull().default(""),
  bookingUrl: text("booking_url").notNull().default(""),
  senderName: text("sender_name").notNull().default(""),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const prospects = pgTable(
  "prospects",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull().default(""),
    title: text("title").notNull().default(""),
    company: text("company").notNull().default(""),
    website: text("website").notNull().default(""),
    linkedinUrl: text("linkedin_url").notNull().default(""),
    location: text("location").notNull().default(""),
    email: text("email").notNull().default(""),
    source: text("source").notNull().default("manual"),
    stage: text("stage").notNull().default("new"),
    enrichment: jsonb("enrichment").$type<Enrichment | null>(),
    messages: jsonb("messages").$type<OutreachMessages | null>(),
    lastReply: text("last_reply").notNull().default(""),
    suggestedReply: text("suggested_reply").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("prospects_user_id_idx").on(table.userId)],
);

export const waitlist = pgTable("waitlist", {
  id: text("id").primaryKey(),
  email: text("email").notNull(),
  plan: text("plan").notNull().default("starter"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const gigProfiles = pgTable("gig_profiles", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  skills: text("skills").notNull().default(""),
  rate: text("rate").notNull().default(""),
  portfolioLinks: text("portfolio_links").notNull().default(""),
  proposals: jsonb("proposals").$type<string[]>().notNull(),
  tone: text("tone").notNull().default(""),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const gigDrafts = pgTable(
  "gig_drafts",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    platform: text("platform").notNull().default("other"),
    jobTitle: text("job_title").notNull().default(""),
    jobUrl: text("job_url").notNull().default(""),
    jobExcerpt: text("job_excerpt").notNull().default(""),
    fitScore: integer("fit_score").notNull().default(0),
    fitReasons: jsonb("fit_reasons").$type<string[]>().notNull(),
    proposal: text("proposal").notNull().default(""),
    screeningAnswers: jsonb("screening_answers").$type<ScreeningAnswer[]>().notNull(),
    suggestedBid: text("suggested_bid").notNull().default(""),
    bidNote: text("bid_note").notNull().default(""),
    method: text("method").notNull().default("template"),
    notice: text("notice").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("gig_drafts_user_id_idx").on(table.userId)],
);
