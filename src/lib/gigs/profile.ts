export const GIG_PLATFORMS = ["upwork", "thumbtack", "angi", "other"] as const;

export type GigPlatform = (typeof GIG_PLATFORMS)[number];

/** Upwork documents a 5,000-character cover letter. Thumbtack and Angi caps are product limits for a short quote. */
export const PLATFORM_CHAR_LIMIT: Record<GigPlatform, number> = {
  upwork: 5000,
  thumbtack: 1500,
  angi: 1500,
  other: 3000,
};

export const PLATFORM_LIMIT_NOTE: Record<GigPlatform, string> = {
  upwork: "Upwork's cover letter limit is 5,000 characters.",
  thumbtack: "Kept under 1,500 characters so it can fit a short Thumbtack quote.",
  angi: "Kept under 1,500 characters so it can fit a short Angi quote.",
  other: "Kept under 3,000 characters.",
};

export type VoiceProfile = {
  skills: string;
  rate: string;
  portfolioLinks: string;
  proposals: string[];
  tone: string;
};

export type ScreeningAnswer = {
  question: string;
  answer: string;
};

export type JobInput = {
  title: string;
  text: string;
  url: string;
  platform: GigPlatform;
};

export type GigDraft = {
  id: string;
  platform: GigPlatform;
  jobTitle: string;
  jobUrl: string;
  jobExcerpt: string;
  fitScore: number;
  fitReasons: string[];
  proposal: string;
  screeningAnswers: ScreeningAnswer[];
  suggestedBid: string;
  bidNote: string;
  method: "ai" | "template";
  notice: string;
  createdAt: string;
};

export const GIG_STORAGE_KEY = "prospect-agent:gig-bids:v1";
export const GIG_HISTORY_LIMIT = 40;
export const JOB_TEXT_MAX = 20_000;

export function emptyVoiceProfile(): VoiceProfile {
  return { skills: "", rate: "", portfolioLinks: "", proposals: ["", "", ""], tone: "" };
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function clip(value: string, max: number): string {
  return value.trim().slice(0, max);
}

function cleanPortfolio(value: string): string {
  return value
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 8)
    .map((line) => (/^\s*javascript:/i.test(line) ? "" : line.slice(0, 300)))
    .filter(Boolean)
    .join("\n");
}

export function sanitizeVoiceProfile(value: unknown): VoiceProfile {
  const record = asRecord(value) ?? {};
  const proposals = Array.isArray(record.proposals) ? record.proposals : [];
  return {
    skills: clip(typeof record.skills === "string" ? record.skills : "", 2000),
    rate: clip(typeof record.rate === "string" ? record.rate : "", 120),
    portfolioLinks: cleanPortfolio(typeof record.portfolioLinks === "string" ? record.portfolioLinks : ""),
    proposals: [0, 1, 2].map((index) => (typeof proposals[index] === "string" ? clip(proposals[index], 8000) : "")),
    tone: clip(typeof record.tone === "string" ? record.tone : "", 400),
  };
}

export function profileReady(profile: VoiceProfile): boolean {
  return Boolean(profile.skills.trim() && profile.rate.trim());
}

export function skillPhrases(skills: string): string[] {
  const seen = new Set<string>();
  const phrases: string[] = [];
  for (const part of skills.split(/[,;\n•]+/)) {
    const phrase = part.trim().replace(/\s+/g, " ");
    if (phrase.length < 2 || phrase.length > 80) continue;
    const key = phrase.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    phrases.push(phrase);
    if (phrases.length >= 40) break;
  }
  return phrases;
}

export function marketplaceOf(hostname: string): GigPlatform | null {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  if (host === "upwork.com" || host.endsWith(".upwork.com")) return "upwork";
  if (host === "thumbtack.com" || host.endsWith(".thumbtack.com")) return "thumbtack";
  if (
    host === "angi.com" ||
    host.endsWith(".angi.com") ||
    host === "angieslist.com" ||
    host.endsWith(".angieslist.com")
  ) {
    return "angi";
  }
  return null;
}

export function platformFromUrl(value: string): GigPlatform | null {
  try {
    return marketplaceOf(new URL(value).hostname);
  } catch {
    return null;
  }
}

export function asPlatform(value: unknown): GigPlatform {
  return typeof value === "string" && (GIG_PLATFORMS as readonly string[]).includes(value)
    ? (value as GigPlatform)
    : "other";
}

const SUBMIT_PATH =
  /\/(apply|submit|checkout|proposals|login|log-in|signin|sign-in|signup|sign-up|register|oauth|auth)(\/|$)/i;

export function unsafeJobUrlReason(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return "That doesn't look like a public URL.";
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return "Only public http(s) links can be read.";
  if (url.username || url.password) return "Links with a username or password are not read.";
  if (SUBMIT_PATH.test(url.pathname)) {
    return "That link looks like a login or a submit action. Paste the job text. This app does not log in or send bids.";
  }
  return null;
}

function unsafeDisplayHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, "").replace(/^\[|\]$/g, "");
  if (!host || host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local")) return true;
  if (host === "::1" || host === "0:0:0:0:0:0:0:1") return true;
  const mapped = host.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  const ip = mapped?.[1] ?? host;
  const parts = ip.split(".").map((part) => Number(part));
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return false;
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127 || a >= 224) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  return false;
}

export function safeHttpUrl(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "http:" && url.protocol !== "https:") return "";
    if (url.username || url.password) return "";
    if (unsafeDisplayHost(url.hostname)) return "";
    if (SUBMIT_PATH.test(url.pathname)) return "";
    return url.toString();
  } catch {
    return "";
  }
}

export function looksLikeLoginWall(title: string, text: string): boolean {
  const blob = `${title}\n${text}`.slice(0, 4000);
  if (
    /log in to (?:view|see|continue)|sign in to continue|you must (?:log|sign) in|create an account to (?:view|see|bid|apply)/i.test(
      blob,
    )
  ) {
    return true;
  }
  const loginHits = blob.match(/\b(log in|sign in|sign up)\b/gi)?.length ?? 0;
  const jobSignals = /\b(budget|hourly|fixed[- ]price|experience level|skills required|screening)\b/i.test(blob);
  if (jobSignals && text.length > 500) return false;
  return loginHits >= 2 && text.length < 1500;
}

export function blockedPageReason(title: string, text: string): string | null {
  const blob = `${title}\n${text}`;
  if (
    /attention required|just a moment|cloudflare|cf-browser-verification|enable javascript and cookies|sorry, you have been blocked/i.test(
      blob,
    )
  ) {
    return "The site blocked the fetch, often with a bot check. Paste the job text. This app will not log in or solve a challenge to get around that.";
  }
  if (looksLikeLoginWall(title, text)) {
    return "That page looks like a login wall. Paste the job text. This app does not log in to Upwork, Thumbtack, Angi, or any other marketplace.";
  }
  return null;
}

export function extractQuestions(text: string): string[] {
  const found: string[] = [];
  const seen = new Set<string>();
  const chunks = text
    .replace(/\r/g, "")
    .split(/\n+|(?<=\?)\s+/)
    .map((part) => part.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  for (const chunk of chunks) {
    if (!chunk.endsWith("?")) continue;
    const question = chunk.replace(/^\d+[\).\]]\s*/, "").slice(0, 300);
    if (question.length < 8) continue;
    const key = question.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    found.push(question);
    if (found.length >= 8) break;
  }
  return found;
}

export function titleFromPaste(text: string): string {
  const lines = text
    .split(/\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const first = lines[0] ?? "Job post";
  const labeled = first.match(/^(?:title|job|project)\s*:\s*(.+)$/i);
  if (labeled?.[1]) return labeled[1].slice(0, 140);
  if (lines.length > 1 && first.length <= 140) return first.replace(/\.+$/, "").slice(0, 140);
  return first.slice(0, 80);
}

export function cleanJobTitle(title: string): string {
  const stripped = title
    .replace(/\s+[|\-–—]\s+(Upwork|Thumbtack|Angi|Angie's List).*$/i, "")
    .replace(/\s+/g, " ")
    .trim();
  return (stripped || "Job post").slice(0, 140);
}

export function clampProposal(text: string, limit: number): string {
  const clean = text.replace(/\r/g, "").trim();
  if (clean.length <= limit) return clean;
  const sliced = clean.slice(0, Math.max(0, limit - 1));
  const lastBreak = Math.max(sliced.lastIndexOf("\n"), sliced.lastIndexOf(" "));
  const base = (lastBreak > limit * 0.6 ? sliced.slice(0, lastBreak) : sliced).trim();
  return `${base}…`;
}

export function sanitizeJob(value: unknown): JobInput | null {
  const record = asRecord(value);
  if (!record) return null;
  const text = typeof record.text === "string" ? record.text.trim().slice(0, JOB_TEXT_MAX) : "";
  if (text.length < 40) return null;
  const url = safeHttpUrl(typeof record.url === "string" ? record.url : "");
  const platform = platformFromUrl(url) ?? asPlatform(record.platform);
  const rawTitle = typeof record.title === "string" ? record.title.trim() : "";
  return {
    title: cleanJobTitle(rawTitle || titleFromPaste(text)),
    text,
    url,
    platform,
  };
}

export function sanitizeGigDraft(value: unknown): GigDraft | null {
  const record = asRecord(value);
  if (!record) return null;
  const id = typeof record.id === "string" ? record.id.trim().slice(0, 80) : "";
  if (!id) return null;
  const answers = Array.isArray(record.screeningAnswers) ? record.screeningAnswers : [];
  const screeningAnswers = answers
    .slice(0, 8)
    .map((item) => {
      const row = asRecord(item);
      if (!row) return null;
      const question = typeof row.question === "string" ? row.question.trim().slice(0, 300) : "";
      const answer = typeof row.answer === "string" ? row.answer.trim().slice(0, 600) : "";
      if (!question && !answer) return null;
      return { question, answer };
    })
    .filter((item): item is ScreeningAnswer => item !== null);
  const reasons = Array.isArray(record.fitReasons)
    ? record.fitReasons.filter((item): item is string => typeof item === "string").map((item) => item.slice(0, 240)).slice(0, 6)
    : [];
  const scoreValue = typeof record.fitScore === "number" ? record.fitScore : Number(record.fitScore);
  const fitScore = Number.isFinite(scoreValue) ? Math.max(0, Math.min(100, Math.round(scoreValue))) : 0;
  const method = record.method === "ai" ? "ai" : "template";
  return {
    id,
    platform: asPlatform(record.platform),
    jobTitle: clip(typeof record.jobTitle === "string" ? record.jobTitle : "", 140) || "Job post",
    jobUrl: safeHttpUrl(typeof record.jobUrl === "string" ? record.jobUrl : ""),
    jobExcerpt: clip(typeof record.jobExcerpt === "string" ? record.jobExcerpt : "", 2000),
    fitScore,
    fitReasons: reasons,
    proposal: clip(typeof record.proposal === "string" ? record.proposal : "", 5000),
    screeningAnswers,
    suggestedBid: clip(typeof record.suggestedBid === "string" ? record.suggestedBid : "", 300),
    bidNote: clip(typeof record.bidNote === "string" ? record.bidNote : "", 400),
    method,
    notice: clip(typeof record.notice === "string" ? record.notice : "", 500),
    createdAt: clip(typeof record.createdAt === "string" ? record.createdAt : "", 40) || new Date().toISOString(),
  };
}
