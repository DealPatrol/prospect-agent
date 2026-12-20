export const CONNECTION_NOTE_MAX = 300;
export const STORAGE_KEY = "prospect-agent:v1";
export const WAITLIST_KEY = "prospect-agent:waitlist";
export const IMPORT_LIMIT = 50;

export const AI_MISSING_NOTICE =
  "AI writing is not switched on here yet, so this draft is a template built from your ideal customer and the public page. Edit it before you send.";

export const AI_FAILURE_NOTICE =
  "The AI writer did not answer, so this draft is a template built from your ideal customer and the public page. Try again in a minute, or edit this one.";

/** Fast short-copy model from the live AI Gateway catalog. Override with AI_GATEWAY_MODEL. */
export const DEFAULT_GATEWAY_MODEL = "openai/gpt-5.4-mini";

export const STAGE_META: {
  id: import("./types").Stage;
  label: string;
  hint: string;
}[] = [
  { id: "new", label: "New", hint: "Not sent yet" },
  { id: "contacted", label: "Contacted", hint: "You sent a message" },
  { id: "replied", label: "Replied", hint: "They wrote back" },
  { id: "meeting_booked", label: "Meeting booked", hint: "A call is on the calendar" },
  { id: "not_interested", label: "Not interested", hint: "Leave them alone" },
];
