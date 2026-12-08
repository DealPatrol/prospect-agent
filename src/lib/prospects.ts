import { CONNECTION_NOTE_MAX } from "./constants";
import type { DraftProspect, Prospect, ProspectSource, Settings, Stage } from "./types";
import { SOURCES, STAGES } from "./types";

export function emptySettings(): Settings {
  return {
    offer: "",
    industry: "",
    title: "",
    location: "",
    companySize: "",
    bookingUrl: "",
    senderName: "",
  };
}

function clip(value: string, max: number): string {
  return value.trim().slice(0, max);
}

export function createProspect(draft: DraftProspect, id = crypto.randomUUID()): Prospect {
  const now = new Date().toISOString();
  return {
    id,
    name: clip(draft.name, 120),
    title: clip(draft.title, 120),
    company: clip(draft.company, 160),
    website: clip(draft.website, 500),
    linkedinUrl: clip(draft.linkedinUrl, 500),
    location: clip(draft.location, 160),
    email: clip(draft.email, 200),
    source: draft.source,
    stage: "new",
    enrichment: null,
    messages: null,
    lastReply: "",
    suggestedReply: "",
    createdAt: now,
    updatedAt: now,
  };
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function str(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export function sanitizeSettings(value: unknown): Settings {
  const record = asRecord(value) ?? {};
  return {
    offer: str(record.offer, 4000),
    industry: str(record.industry, 200),
    title: str(record.title, 120),
    location: str(record.location, 200),
    companySize: str(record.companySize, 120),
    bookingUrl: str(record.bookingUrl, 500),
    senderName: str(record.senderName, 80),
  };
}

function sanitizeSource(value: unknown): ProspectSource {
  return typeof value === "string" && SOURCES.includes(value as ProspectSource)
    ? (value as ProspectSource)
    : "manual";
}

export function sanitizeStage(value: unknown): Stage | null {
  return typeof value === "string" && STAGES.includes(value as Stage) ? (value as Stage) : null;
}

export function sanitizeProspect(value: unknown): Prospect | null {
  const record = asRecord(value);
  if (!record) return null;
  const id = str(record.id, 80);
  if (!id) return null;
  const now = new Date().toISOString();
  const stage = sanitizeStage(record.stage) ?? "new";
  return {
    id,
    name: str(record.name, 120),
    title: str(record.title, 120),
    company: str(record.company, 160),
    website: str(record.website, 500),
    linkedinUrl: str(record.linkedinUrl, 500),
    location: str(record.location, 160),
    email: str(record.email, 200),
    source: sanitizeSource(record.source),
    stage,
    enrichment: sanitizeEnrichment(record.enrichment),
    messages: sanitizeMessages(record.messages),
    lastReply: str(record.lastReply, 4000),
    suggestedReply: str(record.suggestedReply, 4000),
    createdAt: str(record.createdAt, 40) || now,
    updatedAt: str(record.updatedAt, 40) || now,
  };
}

export function sanitizeEnrichment(value: unknown): Prospect["enrichment"] {
  const record = asRecord(value);
  if (!record) return null;
  const method = record.method;
  const allowed = new Set(["page", "ai", "url_only", "skipped"]);
  if (typeof method !== "string" || !allowed.has(method)) return null;
  const signals = Array.isArray(record.signals)
    ? record.signals.filter((item): item is string => typeof item === "string").map((item) => item.slice(0, 180)).slice(0, 6)
    : [];
  return {
    businessName: str(record.businessName, 160),
    whatTheyDo: str(record.whatTheyDo, 600),
    location: str(record.location, 160),
    signals,
    sourceUrl: str(record.sourceUrl, 500),
    method: method as NonNullable<Prospect["enrichment"]>["method"],
    note: str(record.note, 500),
    fetchedAt: str(record.fetchedAt, 40) || new Date().toISOString(),
  };
}

export function sanitizeMessages(value: unknown): Prospect["messages"] {
  const record = asRecord(value);
  if (!record) return null;
  const method = record.method === "ai" || record.method === "template" ? record.method : null;
  if (!method) return null;
  const connection = str(record.connectionNote, CONNECTION_NOTE_MAX);
  return {
    connectionNote: connection,
    firstMessage: str(record.firstMessage, 2000),
    followUp1: str(record.followUp1, 2000),
    followUp2: str(record.followUp2, 2000),
    method,
    notice: str(record.notice, 400),
    generatedAt: str(record.generatedAt, 40) || new Date().toISOString(),
  };
}

export function prospectPatch(value: unknown): Partial<Prospect> | null {
  const record = asRecord(value);
  if (!record) return null;
  const patch: Partial<Prospect> = {};
  if ("name" in record) patch.name = str(record.name, 120);
  if ("title" in record) patch.title = str(record.title, 120);
  if ("company" in record) patch.company = str(record.company, 160);
  if ("website" in record) patch.website = str(record.website, 500);
  if ("linkedinUrl" in record) patch.linkedinUrl = str(record.linkedinUrl, 500);
  if ("location" in record) patch.location = str(record.location, 160);
  if ("email" in record) patch.email = str(record.email, 200);
  if ("stage" in record) {
    const stage = sanitizeStage(record.stage);
    if (!stage) return null;
    patch.stage = stage;
  }
  if ("enrichment" in record) patch.enrichment = sanitizeEnrichment(record.enrichment);
  if ("messages" in record) patch.messages = sanitizeMessages(record.messages);
  if ("lastReply" in record) patch.lastReply = str(record.lastReply, 4000);
  if ("suggestedReply" in record) patch.suggestedReply = str(record.suggestedReply, 4000);
  if ("source" in record) patch.source = sanitizeSource(record.source);
  return patch;
}
