import { insertBookingLink } from "./booking";
import { CONNECTION_NOTE_MAX } from "./constants";
import type { Prospect, Settings } from "./types";

export type DraftCopy = {
  connectionNote: string;
  firstMessage: string;
  followUp1: string;
  followUp2: string;
};

export function clampConnectionNote(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= CONNECTION_NOTE_MAX) return clean;
  const sliced = clean.slice(0, CONNECTION_NOTE_MAX - 1);
  const lastSpace = sliced.lastIndexOf(" ");
  const base = (lastSpace > CONNECTION_NOTE_MAX * 0.6 ? sliced.slice(0, lastSpace) : sliced).trim();
  return `${base}…`;
}

function audience(title: string): string {
  const clean = title.trim().toLowerCase();
  if (!clean) return "owners";
  return clean.endsWith("s") ? clean : `${clean}s`;
}

function asSentence(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return "";
  if (/[.!?…]$/.test(clean)) return clean;
  return `${clean}.`;
}

function shorten(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const sliced = clean.slice(0, max - 1);
  const lastSpace = sliced.lastIndexOf(" ");
  const base = (lastSpace > max * 0.5 ? sliced.slice(0, lastSpace) : sliced).trim();
  return `${base}…`;
}

export function firstName(name: string): string {
  const token = name.trim().split(/\s+/)[0] ?? "";
  if (!token || token.length < 2) return "";
  return token;
}

export function isRefusal(reply: string): boolean {
  return /\b(not interested|no thanks|no thank you|stop emailing|unsubscribe|remove me|don't contact|do not contact|not a fit|pass on this)\b/i.test(
    reply,
  );
}

function pageWasRead(prospect: Prospect): boolean {
  return prospect.enrichment?.method === "page" || prospect.enrichment?.method === "ai";
}

export function draftMessages(prospect: Prospect, settings: Settings): DraftCopy {
  const name = firstName(prospect.name);
  const hello = name ? `Hi ${name}` : "Hi";
  const company = prospect.enrichment?.businessName || prospect.company || "your company";
  const who = audience(settings.title);
  const industry = settings.industry || "companies like yours";
  const place = prospect.enrichment?.location || prospect.location || settings.location;
  const signal = prospect.enrichment?.signals[0];
  const what = prospect.enrichment?.whatTheyDo;
  const offer = settings.offer
    ? shorten(settings.offer, 110)
    : "a straightforward way to get more of the right conversations on the calendar";
  const sender = settings.senderName ? `I'm ${settings.senderName}. ` : "";

  const hook = signal
    ? shorten(signal, 80)
    : what && pageWasRead(prospect)
      ? shorten(what, 80)
      : "";

  const connection = clampConnectionNote(
    [
      `${hello} — I work with ${who} in ${industry}.`,
      hook ? asSentence(`${hook.charAt(0).toUpperCase()}${hook.slice(1)}`) : `Came across ${company}.`,
      asSentence(offer),
    ].join(" "),
  );

  const observation =
    pageWasRead(prospect) && what
      ? `I read ${company}'s site — ${asSentence(shorten(what, 160))}`
      : `${company}${place ? ` in ${place}` : ""} looked like a fit for the people I usually write.`;

  const first = [
    `${hello},`,
    "",
    `${sender}${observation}`,
    "",
    settings.offer
      ? shorten(settings.offer, 280)
      : "I help teams turn that kind of work into booked conversations without adding a big process.",
    settings.bookingUrl ? `\nIf a short look would be useful, here is my calendar:\n${settings.bookingUrl}` : "",
  ]
    .filter((line) => line !== "")
    .join("\n");

  const followUp1 = `${hello} — wanted to leave this at the top of your inbox in case the note about ${company} got buried. Happy to keep it to a few minutes if the timing is better later.`;

  const followUp2 = insertBookingLink(
    `${hello} — last note from me. If a 15-minute look would help ${company}, grab a time that suits you. If not, no need to reply.`,
    settings.bookingUrl,
  );

  return {
    connectionNote: connection,
    firstMessage: first.trim(),
    followUp1: followUp1.trim(),
    followUp2: followUp2.trim(),
  };
}

export function draftReply(prospect: Prospect, reply: string, settings: Settings): string {
  const name = firstName(prospect.name);
  const hello = name ? `Thanks, ${name}.` : "Thanks for the reply.";
  if (isRefusal(reply)) {
    return `${hello} I won't follow up. Appreciate you letting me know.`;
  }
  const company = prospect.company || prospect.enrichment?.businessName || "this";
  const body = `${hello} I read your note. Happy to keep the next step short and specific to ${company}.`;
  return insertBookingLink(body, settings.bookingUrl);
}
