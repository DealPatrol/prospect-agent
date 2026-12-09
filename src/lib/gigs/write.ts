import { generateText, Output } from "ai";
import { z } from "zod";

import { aiConfigured, gatewayModel } from "../ai";
import { claimsSubmitted, draftFromProfile, scoreFit, textIsGrounded } from "./fit";
import {
  clampProposal,
  PLATFORM_CHAR_LIMIT,
  PLATFORM_LIMIT_NOTE,
  safeHttpUrl,
  type GigDraft,
  type JobInput,
  type ScreeningAnswer,
  type VoiceProfile,
} from "./profile";

export const GIG_AI_MISSING =
  "AI writing is off until AI_GATEWAY_API_KEY is set. This proposal is a template built from your voice profile and the job text, not a language model.";

export const GIG_AI_FAILURE =
  "The AI Gateway request failed, so this proposal is a template built from your voice profile and the job text.";

export const GIG_UNGROUNDED =
  "The model added a number that is not in your voice profile or the job, so this proposal is the template instead.";

const proposalSchema = z.object({
  proposal: z.string(),
  screeningAnswers: z.array(z.object({ question: z.string(), answer: z.string() })),
  suggestedBid: z.string(),
  bidNote: z.string(),
});

export type ComposedDraft = Omit<GigDraft, "id" | "createdAt">;

function sourcesOf(profile: VoiceProfile, job: JobInput): string {
  return [profile.skills, profile.rate, profile.portfolioLinks, profile.tone, ...profile.proposals, job.title, job.text].join(
    "\n",
  );
}

function alignAnswers(
  template: ScreeningAnswer[],
  generated: { question: string; answer: string }[],
  sources: string,
): ScreeningAnswer[] {
  return template.map((item, index) => {
    const match =
      generated.find((answer) => answer.question.trim().toLowerCase() === item.question.toLowerCase()) ??
      generated[index];
    const candidate = match?.answer?.trim() ?? "";
    const answer =
      candidate && textIsGrounded(candidate, sources) && !claimsSubmitted(candidate) ? candidate : item.answer;
    return { question: item.question, answer: answer.slice(0, 600) };
  });
}

function voiceBlock(profile: VoiceProfile): string {
  const proposals = profile.proposals.map((item) => item.trim()).filter(Boolean);
  return [
    `Skills: ${profile.skills || "(none)"}`,
    `Rate: ${profile.rate || "(none)"}`,
    `Tone: ${profile.tone || "direct and specific"}`,
    `Portfolio links:\n${profile.portfolioLinks || "(none)"}`,
    proposals.length ? `Past winning proposals, in the user's own words:\n${proposals.map((item, index) => `--- ${index + 1} ---\n${item}`).join("\n")}` : "Past winning proposals: (none)",
  ].join("\n");
}

export async function composeGigDraft(profile: VoiceProfile, job: JobInput): Promise<ComposedDraft> {
  const fit = scoreFit(profile, job);
  const template = draftFromProfile(profile, job);
  const limit = PLATFORM_CHAR_LIMIT[job.platform];
  const base: ComposedDraft = {
    platform: job.platform,
    jobTitle: job.title,
    jobUrl: safeHttpUrl(job.url),
    jobExcerpt: job.text.replace(/\s+/g, " ").trim().slice(0, 2000),
    fitScore: fit.score,
    fitReasons: fit.reasons,
    proposal: template.proposal,
    screeningAnswers: template.screeningAnswers,
    suggestedBid: template.suggestedBid,
    bidNote: template.bidNote,
    method: "template",
    notice: aiConfigured() ? "" : GIG_AI_MISSING,
  };
  if (!aiConfigured()) return base;

  const questions = template.screeningAnswers.map((item, index) => `${index + 1}. ${item.question}`).join("\n");
  try {
    const { output } = await generateText({
      model: gatewayModel(),
      maxOutputTokens: 1200,
      output: Output.object({
        schema: proposalSchema,
        name: "GigProposal",
        description: "A proposal the user will copy and submit themselves",
      }),
      system: [
        "You draft a marketplace proposal the user will copy and submit on their own account.",
        "Never say the bid was submitted, sent, or applied. Never tell the user you will log in, scrape, or click submit.",
        "Use only facts from the voice profile and the job text. Do not invent metrics, years, clients, awards, or rates.",
        "Every number you write must already appear in the voice profile or the job text.",
        "Sound like the saved tone. No 'I hope this finds you well', no hashtags, no emojis, no filler.",
        "Structure the proposal as four short beats: a hook that names the job, proof taken from a saved proposal or portfolio link, one clarifying question, and a clear next step.",
        `Stay under ${limit} characters. ${PLATFORM_LIMIT_NOTE[job.platform]} Prefer under 180 words.`,
        "Answer only the screening questions listed. If a question asks for a fact that is not in the profile, say you would confirm it rather than inventing it.",
        "The suggested bid must use the saved rate and any budget in the job. Do not invent a number between them.",
      ].join(" "),
      prompt: `${voiceBlock(profile)}\n\nPlatform: ${job.platform}\nJob title: ${job.title}\nJob URL (for the user to open, not for you to visit): ${job.url || "(none)"}\n\nJob text:\n${job.text.slice(0, 7000)}\n\nScreening questions to answer, and no others:\n${questions || "(none)"}`,
    });
    if (!output?.proposal?.trim()) throw new Error("empty output");
    const sources = sourcesOf(profile, job);
    const proposalRaw = output.proposal.trim();
    const proposalOk =
      proposalRaw.length >= 40 && textIsGrounded(proposalRaw, sources) && !claimsSubmitted(proposalRaw);
    const bidRaw = output.suggestedBid.trim();
    const bidNoteRaw = output.bidNote.trim();
    const bidOk = Boolean(bidRaw) && textIsGrounded(`${bidRaw}\n${bidNoteRaw}`, sources) && !claimsSubmitted(bidRaw);
    return {
      ...base,
      proposal: clampProposal(proposalOk ? proposalRaw : template.proposal, limit),
      screeningAnswers: proposalOk
        ? alignAnswers(template.screeningAnswers, output.screeningAnswers, sources)
        : template.screeningAnswers,
      suggestedBid: bidOk ? bidRaw.slice(0, 300) : template.suggestedBid,
      bidNote: bidOk ? bidNoteRaw.slice(0, 400) : template.bidNote,
      method: proposalOk ? "ai" : "template",
      notice: proposalOk ? "" : GIG_UNGROUNDED,
    };
  } catch (error) {
    console.error("AI gig proposal failed", error instanceof Error ? error.name : "unknown");
    return { ...base, notice: GIG_AI_FAILURE };
  }
}
