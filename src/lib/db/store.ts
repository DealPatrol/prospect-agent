import { and, desc, eq, inArray } from "drizzle-orm";

import { sanitizeGigDraft, sanitizeVoiceProfile, type GigDraft, type VoiceProfile } from "../gigs/profile";
import { emptySettings } from "../prospects";
import type { Prospect, ProspectSource, Settings, Stage } from "../types";
import { ensureSchema, getDb } from "./index";
import { gigDrafts, gigProfiles, prospects, waitlist, workspaces } from "./schema";

function iso(value: Date | string | null | undefined): string {
  if (!value) return new Date().toISOString();
  return value instanceof Date ? value.toISOString() : value;
}

function toSettings(row: typeof workspaces.$inferSelect | undefined): Settings {
  if (!row) return emptySettings();
  return {
    offer: row.offer,
    industry: row.industry,
    title: row.title,
    location: row.location,
    companySize: row.companySize,
    bookingUrl: row.bookingUrl,
    senderName: row.senderName,
  };
}

function toProspect(row: typeof prospects.$inferSelect): Prospect {
  return {
    id: row.id,
    name: row.name,
    title: row.title,
    company: row.company,
    website: row.website,
    linkedinUrl: row.linkedinUrl,
    location: row.location,
    email: row.email,
    source: row.source as ProspectSource,
    stage: row.stage as Stage,
    enrichment: row.enrichment ?? null,
    messages: row.messages ?? null,
    lastReply: row.lastReply,
    suggestedReply: row.suggestedReply,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

async function ready() {
  const db = getDb();
  if (!db) throw new Error("Database is not configured.");
  await ensureSchema();
  return db;
}

export async function readSettings(userId: string): Promise<Settings> {
  const db = await ready();
  const rows = await db.select().from(workspaces).where(eq(workspaces.userId, userId)).limit(1);
  return toSettings(rows[0]);
}

export async function writeSettings(userId: string, settings: Settings): Promise<Settings> {
  const db = await ready();
  const rows = await db
    .insert(workspaces)
    .values({ userId, ...settings, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: workspaces.userId,
      set: { ...settings, updatedAt: new Date() },
    })
    .returning();
  return toSettings(rows[0]);
}

export async function listProspects(userId: string): Promise<Prospect[]> {
  const db = await ready();
  const rows = await db
    .select()
    .from(prospects)
    .where(eq(prospects.userId, userId))
    .orderBy(desc(prospects.createdAt));
  return rows.map(toProspect);
}

export async function insertProspects(userId: string, rows: Prospect[]): Promise<Prospect[]> {
  const db = await ready();
  if (!rows.length) return [];
  const inserted = await db
    .insert(prospects)
    .values(
      rows.map((row) => ({
        id: row.id,
        userId,
        name: row.name,
        title: row.title,
        company: row.company,
        website: row.website,
        linkedinUrl: row.linkedinUrl,
        location: row.location,
        email: row.email,
        source: row.source,
        stage: row.stage,
        enrichment: row.enrichment,
        messages: row.messages,
        lastReply: row.lastReply,
        suggestedReply: row.suggestedReply,
        createdAt: new Date(row.createdAt),
        updatedAt: new Date(row.updatedAt),
      })),
    )
    .returning();
  return inserted.map(toProspect);
}

export async function patchProspect(
  userId: string,
  id: string,
  patch: Partial<Prospect>,
): Promise<Prospect | null> {
  const db = await ready();
  const set: Partial<typeof prospects.$inferInsert> = { updatedAt: new Date() };
  if (patch.name !== undefined) set.name = patch.name;
  if (patch.title !== undefined) set.title = patch.title;
  if (patch.company !== undefined) set.company = patch.company;
  if (patch.website !== undefined) set.website = patch.website;
  if (patch.linkedinUrl !== undefined) set.linkedinUrl = patch.linkedinUrl;
  if (patch.location !== undefined) set.location = patch.location;
  if (patch.email !== undefined) set.email = patch.email;
  if (patch.source !== undefined) set.source = patch.source;
  if (patch.stage !== undefined) set.stage = patch.stage;
  if (patch.enrichment !== undefined) set.enrichment = patch.enrichment;
  if (patch.messages !== undefined) set.messages = patch.messages;
  if (patch.lastReply !== undefined) set.lastReply = patch.lastReply;
  if (patch.suggestedReply !== undefined) set.suggestedReply = patch.suggestedReply;
  const rows = await db
    .update(prospects)
    .set(set)
    .where(and(eq(prospects.id, id), eq(prospects.userId, userId)))
    .returning();
  return rows[0] ? toProspect(rows[0]) : null;
}

export async function removeProspect(userId: string, id: string): Promise<boolean> {
  const db = await ready();
  const rows = await db
    .delete(prospects)
    .where(and(eq(prospects.id, id), eq(prospects.userId, userId)))
    .returning({ id: prospects.id });
  return rows.length > 0;
}

export async function readGigProfile(userId: string): Promise<VoiceProfile> {
  const db = await ready();
  const rows = await db.select().from(gigProfiles).where(eq(gigProfiles.userId, userId)).limit(1);
  return sanitizeVoiceProfile(rows[0] ?? null);
}

export async function writeGigProfile(userId: string, profile: VoiceProfile): Promise<VoiceProfile> {
  const db = await ready();
  const clean = sanitizeVoiceProfile(profile);
  await db
    .insert(gigProfiles)
    .values({ userId, ...clean, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: gigProfiles.userId,
      set: { ...clean, updatedAt: new Date() },
    });
  return clean;
}

function draftFromRow(row: typeof gigDrafts.$inferSelect): GigDraft {
  return (
    sanitizeGigDraft({
      id: row.id,
      platform: row.platform,
      jobTitle: row.jobTitle,
      jobUrl: row.jobUrl,
      jobExcerpt: row.jobExcerpt,
      fitScore: row.fitScore,
      fitReasons: row.fitReasons,
      proposal: row.proposal,
      screeningAnswers: row.screeningAnswers,
      suggestedBid: row.suggestedBid,
      bidNote: row.bidNote,
      method: row.method,
      notice: row.notice,
      createdAt: iso(row.createdAt),
    }) ?? {
      id: row.id,
      platform: "other",
      jobTitle: "Job post",
      jobUrl: "",
      jobExcerpt: "",
      fitScore: 0,
      fitReasons: [],
      proposal: "",
      screeningAnswers: [],
      suggestedBid: "",
      bidNote: "",
      method: "template",
      notice: "",
      createdAt: iso(row.createdAt),
    }
  );
}

export async function listGigDrafts(userId: string): Promise<GigDraft[]> {
  const db = await ready();
  const rows = await db
    .select()
    .from(gigDrafts)
    .where(eq(gigDrafts.userId, userId))
    .orderBy(desc(gigDrafts.createdAt))
    .limit(40);
  return rows.map(draftFromRow);
}

export async function insertGigDraft(userId: string, draft: GigDraft): Promise<GigDraft> {
  const db = await ready();
  const rows = await db
    .insert(gigDrafts)
    .values({
      id: draft.id,
      userId,
      platform: draft.platform,
      jobTitle: draft.jobTitle,
      jobUrl: draft.jobUrl,
      jobExcerpt: draft.jobExcerpt,
      fitScore: draft.fitScore,
      fitReasons: draft.fitReasons,
      proposal: draft.proposal,
      screeningAnswers: draft.screeningAnswers,
      suggestedBid: draft.suggestedBid,
      bidNote: draft.bidNote,
      method: draft.method,
      notice: draft.notice,
      createdAt: new Date(draft.createdAt),
    })
    .returning();
  const extras = await db
    .select({ id: gigDrafts.id })
    .from(gigDrafts)
    .where(eq(gigDrafts.userId, userId))
    .orderBy(desc(gigDrafts.createdAt))
    .offset(40);
  if (extras.length) {
    await db.delete(gigDrafts).where(
      and(
        eq(gigDrafts.userId, userId),
        inArray(
          gigDrafts.id,
          extras.map((row) => row.id),
        ),
      ),
    );
  }
  return draftFromRow(rows[0]);
}

export async function addWaitlist(email: string, plan: string): Promise<void> {
  const db = await ready();
  await db.insert(waitlist).values({
    id: crypto.randomUUID(),
    email,
    plan,
  });
}
