export const CONNECTION_NOTE_MAX = 300;
export const STORAGE_KEY = "prospect-agent:v1";
export const WAITLIST_KEY = "prospect-agent:waitlist";
export const IMPORT_LIMIT = 50;

export const AI_MISSING_NOTICE =
  "AI writing is off until AI_GATEWAY_API_KEY is set. This draft is a template built from your ICP and the public page, not a language model.";

export const AI_FAILURE_NOTICE =
  "The AI Gateway request failed, so this draft is a template built from your ICP and the public page. Check AI_GATEWAY_API_KEY and try again.";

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
