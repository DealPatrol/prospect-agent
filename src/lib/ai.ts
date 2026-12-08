import { generateText, Output } from "ai";
import { z } from "zod";

import { AI_FAILURE_NOTICE, AI_MISSING_NOTICE, DEFAULT_GATEWAY_MODEL } from "./constants";
import {
  clampConnectionNote,
  draftMessages,
  draftReply,
  isRefusal,
} from "./messages-template";
import { insertBookingLink } from "./booking";
import type { OutreachMessages, Prospect, Settings } from "./types";

const messageSchema = z.object({
  connectionNote: z.string(),
  firstMessage: z.string(),
  followUp1: z.string(),
  followUp2: z.string(),
});

const enrichSchema = z.object({
  businessName: z.string(),
  whatTheyDo: z.string(),
  location: z.string(),
  signals: z.array(z.string()),
});

const replySchema = z.object({
  suggestedReply: z.string(),
});

export function aiConfigured(): boolean {
  return Boolean(process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN);
}

export function gatewayModel(): string {
  const configured = process.env.AI_GATEWAY_MODEL?.trim();
  return configured || DEFAULT_GATEWAY_MODEL;
}

function stamp(copy: ReturnType<typeof draftMessages>, method: OutreachMessages["method"], notice: string): OutreachMessages {
  return {
    ...copy,
    connectionNote: clampConnectionNote(copy.connectionNote),
    method,
    notice,
    generatedAt: new Date().toISOString(),
  };
}

function prospectFacts(prospect: Prospect, settings: Settings): string {
  return [
    `Sender name: ${settings.senderName || "(not set)"}`,
    `Offer: ${settings.offer || "(not set)"}`,
    `Ideal customer industry: ${settings.industry || "(not set)"}`,
    `Ideal customer title: ${settings.title || "(not set)"}`,
    `Ideal customer location: ${settings.location || "(not set)"}`,
    `Ideal customer company size: ${settings.companySize || "(not set)"}`,
    `Booking link: ${settings.bookingUrl || "(none)"}`,
    `Prospect name: ${prospect.name || "(unknown)"}`,
    `Prospect title: ${prospect.title || "(unknown)"}`,
    `Prospect company: ${prospect.company || "(unknown)"}`,
    `Prospect location: ${prospect.location || "(unknown)"}`,
    `Public website: ${prospect.website || "(none)"}`,
    `LinkedIn URL saved for the user to open manually: ${prospect.linkedinUrl || "(none)"}`,
    `Enrichment method: ${prospect.enrichment?.method || "none"}`,
    `Business name from the public page: ${prospect.enrichment?.businessName || "(unknown)"}`,
    `What they do, from the public page only: ${prospect.enrichment?.whatTheyDo || "(unknown)"}`,
    `Location from the public page: ${prospect.enrichment?.location || "(unknown)"}`,
    `Signals from the public page: ${(prospect.enrichment?.signals || []).join("; ") || "(none)"}`,
    `Enrichment note: ${prospect.enrichment?.note || "(none)"}`,
  ].join("\n");
}

export async function writeMessages(prospect: Prospect, settings: Settings): Promise<OutreachMessages> {
  const fallback = draftMessages(prospect, settings);
  if (!aiConfigured()) {
    return stamp(fallback, "template", AI_MISSING_NOTICE);
  }

  try {
    const { output } = await generateText({
      model: gatewayModel(),
      maxOutputTokens: 900,
      output: Output.object({
        schema: messageSchema,
        name: "OutreachDrafts",
        description: "A connection note and three messages the user will send themselves",
      }),
      system: [
        "You write outreach a person will copy and send from their own account.",
        "Never claim that anyone viewed a LinkedIn profile, scraped LinkedIn, or automated a connection or message.",
        "Use only the facts in the prompt. If a fact is missing, leave it out. Do not invent metrics, mutual connections, or news.",
        "Sound like a specific person. No 'I hope this finds you well', no hashtags, no emojis, no hype adjectives.",
        "The connection note must be 300 characters or fewer, including spaces, and must not include a URL.",
        "Put the booking link in the first message and the second follow-up when one is provided. Omit it when it is none.",
        "The first follow-up is a short bump. The second follow-up is a last note that lets them decline easily.",
      ].join(" "),
      prompt: prospectFacts(prospect, settings),
    });
    if (!output) throw new Error("empty output");
    const first = output.firstMessage.trim() || fallback.firstMessage;
    const followUp2 = output.followUp2.trim() || fallback.followUp2;
    return stamp(
      {
        connectionNote: output.connectionNote.trim() || fallback.connectionNote,
        firstMessage: insertBookingLink(first, settings.bookingUrl),
        followUp1: output.followUp1.trim() || fallback.followUp1,
        followUp2: insertBookingLink(followUp2, settings.bookingUrl),
      },
      "ai",
      "",
    );
  } catch (error) {
    console.error("AI message generation failed", error instanceof Error ? error.name : "unknown");
    return stamp(fallback, "template", AI_FAILURE_NOTICE);
  }
}

export async function suggestReply(
  prospect: Prospect,
  reply: string,
  settings: Settings,
): Promise<{ suggestedReply: string; method: "ai" | "template"; notice: string }> {
  if (isRefusal(reply)) {
    return { suggestedReply: draftReply(prospect, reply, settings), method: "template", notice: "" };
  }
  if (!aiConfigured()) {
    return {
      suggestedReply: draftReply(prospect, reply, settings),
      method: "template",
      notice: AI_MISSING_NOTICE,
    };
  }
  try {
    const { output } = await generateText({
      model: gatewayModel(),
      maxOutputTokens: 400,
      output: Output.object({
        schema: replySchema,
        name: "ReplyDraft",
        description: "A short reply the user will send themselves",
      }),
      system: [
        "Write a short reply the user will send themselves.",
        "Answer what the prospect actually said. Do not invent facts.",
        "If they are interested or asking a question, include the booking link once when one is provided.",
        "If they are declining, acknowledge it and do not include the booking link.",
        "No emojis. No claims about LinkedIn automation.",
      ].join(" "),
      prompt: `${prospectFacts(prospect, settings)}\n\nTheir reply:\n${reply.slice(0, 4000)}`,
    });
    const text = output?.suggestedReply?.trim();
    if (!text) throw new Error("empty output");
    const withLink = /not interested|no thanks|won't follow/i.test(text)
      ? text
      : insertBookingLink(text, settings.bookingUrl);
    return { suggestedReply: withLink, method: "ai", notice: "" };
  } catch (error) {
    console.error("AI reply generation failed", error instanceof Error ? error.name : "unknown");
    return {
      suggestedReply: draftReply(prospect, reply, settings),
      method: "template",
      notice: AI_FAILURE_NOTICE,
    };
  }
}

export async function structurePage(input: {
  pageText: string;
  title: string;
  description: string;
  fallbackName: string;
}): Promise<{ businessName: string; whatTheyDo: string; location: string; signals: string[] } | null> {
  if (!aiConfigured()) return null;
  try {
    const { output } = await generateText({
      model: gatewayModel(),
      maxOutputTokens: 500,
      output: Output.object({
        schema: enrichSchema,
        name: "PublicPageFacts",
        description: "Facts taken only from a public company web page",
      }),
      system:
        "Extract facts that are explicitly on the page. If a field is not on the page, return an empty string or an empty list. Do not use outside knowledge. Signals are short phrases a salesperson could mention, each under 120 characters, at most 5.",
      prompt: `Title: ${input.title}\nDescription: ${input.description}\nFallback business name: ${input.fallbackName}\n\nPage text:\n${input.pageText.slice(0, 6000)}`,
    });
    if (!output) return null;
    return {
      businessName: output.businessName.trim(),
      whatTheyDo: output.whatTheyDo.trim(),
      location: output.location.trim(),
      signals: output.signals.map((signal) => signal.trim()).filter(Boolean).slice(0, 5),
    };
  } catch (error) {
    console.error("AI page structuring failed", error instanceof Error ? error.name : "unknown");
    return null;
  }
}
