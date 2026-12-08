import { index, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";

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
