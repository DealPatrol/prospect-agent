import {
  clampProposal,
  extractQuestions,
  PLATFORM_CHAR_LIMIT,
  skillPhrases,
  type JobInput,
  type ScreeningAnswer,
  type VoiceProfile,
} from "./profile";

type Range = { min: number; max: number };

const AMOUNT = String.raw`((?:\d{1,3}(?:,\d{3})*|\d+)(?:\.\d{1,2})?)`;
const TAIL = String.raw`(?:\s*(?:\/\s*h(?:ou)?r|per\s+hour))?`;
const RANGE_RE = new RegExp(String.raw`\$\s*${AMOUNT}\s*(?:–|—|-|to)\s*\$?\s*${AMOUNT}${TAIL}`, "gi");
const SINGLE_RE = new RegExp(String.raw`\$\s*${AMOUNT}${TAIL}`, "gi");

type Hit = Range & { kind: "hourly" | "fixed" };

function parseAmount(raw: string): number | null {
  const amount = Number(raw.replace(/,/g, ""));
  if (!Number.isFinite(amount) || amount <= 0 || amount > 10_000_000) return null;
  return amount;
}

export function formatMoney(amount: number): string {
  const rounded = Math.round(amount * 100) / 100;
  const [whole, fraction] = String(rounded).split(".");
  const withCommas = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return fraction ? `${withCommas}.${fraction}` : withCommas;
}

function kindFor(text: string, start: number, end: number, raw: string): Hit["kind"] {
  if (/\/\s*h(?:ou)?r|per\s+hour/i.test(raw)) return "hourly";
  const around = text.slice(Math.max(0, start - 40), Math.min(text.length, end + 24));
  if (/\bhourly\b|\bper hour\b/i.test(around)) return "hourly";
  return "fixed";
}

export function readMoney(text: string): { hourly: Range | null; fixed: Range | null } {
  const occupied: Array<{ start: number; end: number }> = [];
  const hits: Hit[] = [];
  const overlaps = (start: number, end: number) => occupied.some((span) => start < span.end && end > span.start);

  for (const match of text.matchAll(RANGE_RE)) {
    const start = match.index ?? 0;
    const end = start + match[0].length;
    if (overlaps(start, end)) continue;
    const min = parseAmount(match[1] ?? "");
    const max = parseAmount(match[2] ?? "");
    if (min == null || max == null) continue;
    occupied.push({ start, end });
    hits.push({ min: Math.min(min, max), max: Math.max(min, max), kind: kindFor(text, start, end, match[0]) });
  }

  for (const match of text.matchAll(SINGLE_RE)) {
    const start = match.index ?? 0;
    const end = start + match[0].length;
    if (overlaps(start, end)) continue;
    const amount = parseAmount(match[1] ?? "");
    if (amount == null) continue;
    occupied.push({ start, end });
    hits.push({ min: amount, max: amount, kind: kindFor(text, start, end, match[0]) });
  }

  const merge = (kind: Hit["kind"]): Range | null => {
    const group = hits.filter((hit) => hit.kind === kind);
    if (!group.length) return null;
    return {
      min: Math.min(...group.map((hit) => hit.min)),
      max: Math.max(...group.map((hit) => hit.max)),
    };
  };

  return { hourly: merge("hourly"), fixed: merge("fixed") };
}

function rangeLabel(range: Range, suffix = ""): string {
  if (range.min === range.max) return `$${formatMoney(range.min)}${suffix}`;
  return `$${formatMoney(range.min)}–$${formatMoney(range.max)}${suffix}`;
}

function overlapPoint(user: Range, job: Range): number | null {
  const low = Math.max(user.min, job.min);
  const high = Math.min(user.max, job.max);
  if (low > high) return null;
  const candidates = [user.min, user.max, job.min, job.max].filter((amount) => amount >= low && amount <= high);
  return candidates.length ? Math.max(...candidates) : null;
}

export function suggestBid(rate: string, jobText: string): { text: string; note: string } {
  const user = readMoney(rate);
  const job = readMoney(jobText);
  const saved = rate.trim().replace(/\s+/g, " ");

  if (user.hourly && job.hourly) {
    const point = overlapPoint(user.hourly, job.hourly);
    if (point != null) {
      return {
        text: `Bid $${formatMoney(point)}/hr.`,
        note: `That figure is already in your rate or the posted hourly range (${rangeLabel(job.hourly, "/hr")}).`,
      };
    }
    return {
      text: `Your rate is ${rangeLabel(user.hourly, "/hr")} and the post shows ${rangeLabel(job.hourly, "/hr")}. They do not overlap. Hold your rate or skip the job.`,
      note: "No in-between bid was invented.",
    };
  }

  if (user.fixed && job.fixed && !(user.hourly && job.hourly)) {
    const point = overlapPoint(user.fixed, job.fixed);
    if (point != null) {
      return {
        text: `Bid $${formatMoney(point)}.`,
        note: `That figure is already in your rate or the posted budget (${rangeLabel(job.fixed)}).`,
      };
    }
    return {
      text: `Your rate is ${rangeLabel(user.fixed)} and the post shows ${rangeLabel(job.fixed)}. They do not overlap. Hold your rate or skip the job.`,
      note: "No in-between bid was invented.",
    };
  }

  if ((user.hourly && job.fixed && !job.hourly) || (user.fixed && job.hourly && !user.hourly)) {
    return {
      text: saved ? `Bid ${saved}.` : "No bid suggested.",
      note: "Your rate and the posted budget are not the same type (hourly versus fixed), so this repeats your saved rate instead of converting it.",
    };
  }

  if (user.hourly) {
    return {
      text: `Bid ${rangeLabel(user.hourly, "/hr")}.`,
      note: "The post did not include a budget I could read, so this is the rate on your voice profile.",
    };
  }
  if (user.fixed) {
    return {
      text: `Bid ${rangeLabel(user.fixed)}.`,
      note: "The post did not include a budget I could read, so this is the rate on your voice profile.",
    };
  }

  return {
    text: saved ? `Bid ${saved}.` : "No bid suggested.",
    note: saved
      ? "Could not read a dollar amount, so this repeats the rate you saved."
      : "Add a rate to your voice profile before relying on a bid.",
  };
}

function budgetPoints(rate: string, jobText: string): { points: number; reason: string } {
  const user = readMoney(rate);
  const job = readMoney(jobText);
  const userHas = Boolean(user.hourly || user.fixed);
  const jobHas = Boolean(job.hourly || job.fixed);
  if (!userHas && !jobHas) return { points: 12, reason: "No rate or budget to compare." };
  if (!userHas) return { points: 8, reason: "The post has a budget, and your voice profile has no rate yet." };
  if (!jobHas) return { points: 12, reason: "The post has no budget I could read. Your saved rate still stands." };

  if (user.hourly && job.hourly) {
    if (overlapPoint(user.hourly, job.hourly) != null) {
      return { points: 25, reason: `Your hourly rate overlaps the posted range (${rangeLabel(job.hourly, "/hr")}).` };
    }
    if (user.hourly.min > job.hourly.max) {
      return { points: 4, reason: `Your hourly rate is above the posted range (${rangeLabel(job.hourly, "/hr")}).` };
    }
    return { points: 18, reason: `Your hourly rate is under the posted range (${rangeLabel(job.hourly, "/hr")}).` };
  }

  if (user.fixed && job.fixed) {
    if (overlapPoint(user.fixed, job.fixed) != null) {
      return { points: 25, reason: `Your fixed rate overlaps the posted budget (${rangeLabel(job.fixed)}).` };
    }
    if (user.fixed.min > job.fixed.max) {
      return { points: 4, reason: `Your fixed rate is above the posted budget (${rangeLabel(job.fixed)}).` };
    }
    return { points: 18, reason: `Your fixed rate is under the posted budget (${rangeLabel(job.fixed)}).` };
  }

  return {
    points: 10,
    reason: "Your rate and the posted budget are different types (hourly versus fixed), so they were not treated as a match.",
  };
}

const STOP = new Set([
  "about",
  "their",
  "there",
  "which",
  "would",
  "could",
  "should",
  "these",
  "those",
  "other",
  "after",
  "before",
  "where",
  "while",
  "using",
  "under",
  "again",
]);

function sharedWord(proof: string, haystack: string): string | null {
  const words = proof.toLowerCase().match(/[a-z][a-z0-9+]{4,}/g) ?? [];
  for (const word of words) {
    if (STOP.has(word)) continue;
    if (haystack.includes(word)) return word;
  }
  return null;
}

function proofPoints(
  profile: VoiceProfile,
  haystack: string,
  matched: string[],
): { points: number; reason: string } {
  const proofText = `${profile.portfolioLinks}\n${profile.proposals.join("\n")}`.trim();
  if (!proofText) {
    return {
      points: 0,
      reason: "Add a portfolio link or a past winning proposal so the draft has proof to use.",
    };
  }
  const proofHay = proofText.toLowerCase();
  const echoed = matched.find((phrase) => proofHay.includes(phrase.toLowerCase()));
  if (echoed) {
    return {
      points: 15,
      reason: `A saved proposal or portfolio link mentions ${echoed}, which is also in the post.`,
    };
  }
  const overlap = sharedWord(proofText, haystack);
  if (overlap) {
    return { points: 15, reason: `Your saved proof and the post both mention “${overlap}”.` };
  }
  return { points: 8, reason: "You have saved proof, and none of it uses the same words as this post." };
}

function list(items: string[]): string {
  if (items.length <= 1) return items[0] ?? "";
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`;
}

export function scoreFit(profile: VoiceProfile, job: { title: string; text: string }): { score: number; reasons: string[] } {
  const phrases = skillPhrases(profile.skills);
  const haystack = `${job.title}\n${job.text}`.toLowerCase();
  const matched = phrases.filter((phrase) => haystack.includes(phrase.toLowerCase()));
  const skillPoints = phrases.length ? Math.round((matched.length / phrases.length) * 60) : 12;
  const skillReason = !phrases.length
    ? "No skills saved yet, so skill fit is only a placeholder."
    : matched.length
      ? `Matches ${list(matched.slice(0, 3))}.`
      : "None of the saved skills appear in the post.";
  const budget = budgetPoints(profile.rate, `${job.title}\n${job.text}`);
  const proof = proofPoints(profile, haystack, matched);
  return {
    score: Math.max(0, Math.min(100, skillPoints + budget.points + proof.points)),
    reasons: [skillReason, budget.reason, proof.reason],
  };
}

function proofLine(profile: VoiceProfile, matched: string[]): string {
  const links = profile.portfolioLinks
    .split(/\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const proposals = profile.proposals.map((item) => item.replace(/\s+/g, " ").trim()).filter(Boolean);
  const skill = matched[0];
  const related = skill ? proposals.find((item) => item.toLowerCase().includes(skill.toLowerCase())) : proposals[0];
  if (related) {
    const excerpt = related.length > 180 ? `${related.slice(0, 176).trim()}…` : related;
    return `Proof from a proposal that already won: ${excerpt}`;
  }
  if (links[0]) return `Relevant work is here: ${links[0]}`;
  if (skill) {
    return `I do ${skill} work. There is no past proposal or portfolio link saved, so I am not adding a result I cannot point to.`;
  }
  return "I am not adding a result here, because the voice profile has no past proposal or portfolio link.";
}

function answerFor(question: string, profile: VoiceProfile, matched: string[]): string {
  const q = question.toLowerCase();
  if (/rate|hourly|charge|price|budget|cost/.test(q)) {
    return profile.rate.trim()
      ? `My rate is ${profile.rate.trim()}.`
      : "I would rather confirm the rate than guess a number.";
  }
  if (/available|availability|start|when can you/.test(q)) {
    return "Tell me the start date in your reply and I will confirm it before you award the job.";
  }
  if (/year|how long|how many years/.test(q)) {
    return "I am not putting a year count in this answer unless it is already written in a saved proposal.";
  }
  const named =
    matched.find((phrase) => q.includes(phrase.toLowerCase())) ||
    skillPhrases(profile.skills).find((phrase) => q.includes(phrase.toLowerCase()));
  const link = profile.portfolioLinks
    .split(/\n/)
    .map((line) => line.trim())
    .filter(Boolean)[0];
  if (named && link) return `Yes for ${named}. A relevant link: ${link}`;
  if (named) return `Yes. The relevant skill in my profile is ${named}. I am not adding a client or a metric that is not saved there.`;
  return "I can speak to the work in my profile, and I would rather confirm this detail than invent it.";
}

function clarifyingQuestion(questions: string[]): string {
  const aboutTheFreelancer =
    /^(have you|do you|can you|are you|could you|would you|what(?:'s| is) your|how many years|how long have you|how much do you|when can you)/i;
  const aboutTheWork = questions.find((question) => !aboutTheFreelancer.test(question));
  return aboutTheWork ?? "What does the first version need to include, and what is out of scope?";
}

export function draftFromProfile(
  profile: VoiceProfile,
  job: JobInput,
): {
  proposal: string;
  screeningAnswers: ScreeningAnswer[];
  suggestedBid: string;
  bidNote: string;
} {
  const phrases = skillPhrases(profile.skills);
  const haystack = `${job.title}\n${job.text}`.toLowerCase();
  const matched = phrases.filter((phrase) => haystack.includes(phrase.toLowerCase()));
  const hookSkill = matched[0] || phrases[0] || "the work in the post";
  const title = job.title || "This project";
  const warm = /warm|friendly|casual/i.test(profile.tone);
  const hook = warm ? `${title} looks like a ${hookSkill} job I can take.` : `${title}. I can take the ${hookSkill} work.`;
  const questions = extractQuestions(job.text);
  const question = clarifyingQuestion(questions);
  const proposal = clampProposal(
    [hook, proofLine(profile, matched), `One question before I scope it: ${question}`, "If that is the shape you want, reply with the deadline and how you like to work, and I will send a short plan."].join(
      "\n\n",
    ),
    PLATFORM_CHAR_LIMIT[job.platform],
  );
  const bid = suggestBid(profile.rate, `${job.title}\n${job.text}`);
  return {
    proposal,
    screeningAnswers: questions.map((item) => ({
      question: item,
      answer: clampProposal(answerFor(item, profile, matched), 600),
    })),
    suggestedBid: bid.text,
    bidNote: bid.note,
  };
}

export function numbersIn(text: string): string[] {
  return [...text.matchAll(/\d[\d,]*(?:\.\d+)?/g)].map((match) => {
    const raw = match[0].replace(/,/g, "");
    return /^\d+\.0+$/.test(raw) ? raw.replace(/\.0+$/, "") : raw;
  });
}

export function textIsGrounded(text: string, sources: string): boolean {
  const allowed = new Set(numbersIn(sources));
  return numbersIn(text).every((value) => allowed.has(value));
}

export function claimsSubmitted(text: string): boolean {
  return /\b(i (?:have |'ve )?(?:already )?submitted|bid (?:has been|was) (?:sent|submitted)|i applied for you|auto-?submitted)\b/i.test(
    text,
  );
}
