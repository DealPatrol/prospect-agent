import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { parseFeed } from "./feed";
import { fetchPublicText, readJobSource } from "./fetch";
import { draftFromProfile, scoreFit, suggestBid, textIsGrounded } from "./fit";
import {
  blockedPageReason,
  clampProposal,
  extractQuestions,
  safeHttpUrl,
  sanitizeVoiceProfile,
  type JobInput,
  type VoiceProfile,
} from "./profile";

const profile: VoiceProfile = {
  skills: "Next.js, Postgres",
  rate: "$90/hr",
  portfolioLinks: "https://example.com/work",
  proposals: ["Rebuilt a marketing site in Next.js and Postgres for a fixed scope.", "", ""],
  tone: "direct",
};

function job(text: string, platform: JobInput["platform"] = "upwork"): JobInput {
  return { title: "Marketing site rebuild", text, url: "", platform };
}

describe("scoreFit", () => {
  it("scores a skill match higher than an unrelated post", () => {
    const close = scoreFit(profile, job("Need a Next.js and Postgres rebuild. Hourly: $80-$120/hr."));
    const far = scoreFit(profile, job("Walk dogs on weekday mornings in the park."));
    assert.ok(close.score > far.score);
    assert.match(close.reasons.join(" "), /Next\.js/);
    assert.match(far.reasons.join(" "), /None of the saved skills/);
  });

  it("notes when the saved rate is above the posted range", () => {
    const fit = scoreFit(profile, job("Small fix. Hourly range $20-$40/hr."));
    assert.match(fit.reasons.join(" "), /above the posted range/);
  });
});

describe("suggestBid", () => {
  it("uses the profile rate when it sits inside the posted range", () => {
    const bid = suggestBid("$90/hr", "Hourly: $80-$120/hr");
    assert.match(bid.text, /\$90\/hr/);
    assert.doesNotMatch(bid.text, /\$100/);
  });

  it("does not invent a number between a higher rate and a lower budget", () => {
    const bid = suggestBid("$90/hr", "Hourly: $40-$60/hr");
    assert.match(bid.text, /\$90\/hr/);
    assert.match(bid.text, /\$40–\$60\/hr|\$60\/hr/);
    assert.match(bid.note, /invented/i);
    assert.equal(textIsGrounded(bid.text, "$90/hr\nHourly: $40-$60/hr"), true);
  });

  it("repeats a fixed rate that fits under the posted budget", () => {
    const bid = suggestBid("$2,000 fixed", "Budget $2,000–$3,500");
    assert.match(bid.text, /\$2,000/);
    assert.doesNotMatch(bid.text, /\$2,500|\$3,000/);
  });
});

describe("draftFromProfile", () => {
  it("includes a hook, proof, a question, and a next step inside the platform limit", () => {
    const draft = draftFromProfile(
      profile,
      job("Need Next.js help.\nHave you shipped a Next.js site?\nWhat is your hourly rate?"),
    );
    assert.match(draft.proposal, /Next\.js/);
    assert.match(draft.proposal, /Proof from a proposal/);
    assert.match(draft.proposal, /One question before I scope it: What does the first version need to include/);
    assert.doesNotMatch(draft.proposal, /Have you shipped/);
    assert.match(draft.proposal, /short plan/);
    assert.ok(draft.proposal.length <= 5000);
    assert.equal(draft.screeningAnswers.length, 2);
    assert.match(draft.screeningAnswers[1]?.answer ?? "", /\$90\/hr/);
    assert.doesNotMatch(draft.proposal, /submitted/i);
  });

  it("clamps a long proposal to the Thumbtack cap", () => {
    const long = draftFromProfile(
      { ...profile, proposals: ["Won. ".repeat(800)] },
      job("Need Next.js help for a local site rebuild this month.", "thumbtack"),
    );
    assert.ok(long.proposal.length <= 1500);
    assert.ok(clampProposal("word ".repeat(400), 1500).length <= 1500);
  });
});

describe("extractQuestions", () => {
  it("keeps real questions and skips statements", () => {
    const questions = extractQuestions("Build the site.\n1. Have you shipped a Next.js site?\nWe need it fast.");
    assert.deepEqual(questions, ["Have you shipped a Next.js site?"]);
  });
});

describe("blocked pages", () => {
  it("treats a login wall and a bot check as not a job", () => {
    assert.match(blockedPageReason("Log in", "Log in to view this job. Sign up to continue.") ?? "", /login wall/i);
    assert.match(blockedPageReason("Attention Required! | Cloudflare", "Just a moment") ?? "", /blocked/i);
    assert.equal(blockedPageReason("Next.js rebuild", "Budget $2,000. Hourly work. ".repeat(40)), null);
  });
});

describe("parseFeed", () => {
  it("reads RSS items and Atom entries", () => {
    const rss = `<?xml version="1.0"?><rss version="2.0"><channel><title>Jobs</title>
      <item><title><![CDATA[Next.js site]]></title><link>https://example.com/jobs/1</link>
      <description><![CDATA[Need <b>Postgres</b> help.]]></description></item>
      <item><title>Empty skip</title><link>https://example.com/apply</link><description>no</description></item>
      </channel></rss>`;
    const items = parseFeed(rss);
    assert.equal(items[0]?.title, "Next.js site");
    assert.equal(items[0]?.url, "https://example.com/jobs/1");
    assert.match(items[0]?.excerpt ?? "", /Postgres/);
    assert.equal(items[0]?.excerpt.includes("<b>"), false);

    const atom = `<feed><entry><title>Atom job</title>
      <link rel="alternate" href="https://example.com/jobs/2"/>
      <summary>A short summary.</summary></entry></feed>`;
    const atomItems = parseFeed(atom);
    assert.equal(atomItems[0]?.title, "Atom job");
    assert.equal(atomItems[0]?.url, "https://example.com/jobs/2");
  });
});

describe("sanitizeVoiceProfile", () => {
  it("keeps three proposals and drops a javascript link", () => {
    const clean = sanitizeVoiceProfile({
      skills: "Writing",
      rate: "$10",
      portfolioLinks: "javascript:alert(1)\nhttps://example.com/a",
      proposals: ["one", "two", "three", "four"],
      tone: "dry",
    });
    assert.deepEqual(clean.proposals, ["one", "two", "three"]);
    assert.equal(clean.portfolioLinks, "https://example.com/a");
  });
});

describe("safeHttpUrl", () => {
  it("drops private hosts and submit links", () => {
    assert.equal(safeHttpUrl("http://127.0.0.1/secret"), "");
    assert.equal(safeHttpUrl("https://www.upwork.com/ab/proposals/job/~abc/apply/"), "");
    assert.equal(safeHttpUrl("https://example.com/jobs/1"), "https://example.com/jobs/1");
  });
});

describe("readJobSource", () => {
  it("falls back to pasted text without keeping a private URL", async () => {
    const result = await readJobSource({
      url: "http://127.0.0.1/secret",
      text: "Title: Next.js rebuild\n\nNeed Next.js and Postgres help for a marketing site rebuild this month.",
      platform: "upwork",
    });
    assert.ok(!("error" in result));
    if ("error" in result) return;
    assert.equal(result.job.url, "");
    assert.match(result.note, /Using the text you pasted/);
    assert.match(result.job.text, /Next\.js/);
  });
});

describe("fetchPublicText", () => {
  it("does not fetch loopback, a submit URL, or LinkedIn", async () => {
    const local = await fetchPublicText("http://127.0.0.1/jobs");
    assert.ok("skipped" in local);
    assert.match(local.skipped, /not a public website/i);

    const submit = await fetchPublicText("https://www.upwork.com/ab/proposals/job/~abc/apply/");
    assert.ok("skipped" in submit);
    assert.match(submit.skipped, /does not log in or send bids/i);

    const linkedin = await fetchPublicText("https://www.linkedin.com/jobs/view/123");
    assert.ok("skipped" in linkedin);
    assert.match(linkedin.skipped, /LinkedIn/i);
  });
});
