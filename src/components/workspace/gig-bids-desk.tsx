"use client";

import { useEffect, useState } from "react";

import {
  asPlatform,
  emptyVoiceProfile,
  GIG_HISTORY_LIMIT,
  GIG_STORAGE_KEY,
  PLATFORM_CHAR_LIMIT,
  PLATFORM_LIMIT_NOTE,
  safeHttpUrl,
  sanitizeGigDraft,
  sanitizeVoiceProfile,
  type GigDraft,
  type GigPlatform,
  type JobInput,
  type ScreeningAnswer,
  type VoiceProfile,
} from "@/lib/gigs/profile";

import { useWorkspace } from "./workspace-provider";

const PLATFORM_LABEL: Record<GigPlatform, string> = {
  upwork: "Upwork",
  thumbtack: "Thumbtack",
  angi: "Angi",
  other: "Other",
};

type FeedJob = {
  title: string;
  url: string;
  excerpt: string;
  platform: GigPlatform;
  fitScore: number;
  fitReasons: string[];
};

function loadLocal(): { profile: VoiceProfile; drafts: GigDraft[] } {
  try {
    const raw = localStorage.getItem(GIG_STORAGE_KEY);
    if (!raw) return { profile: emptyVoiceProfile(), drafts: [] };
    const parsed = JSON.parse(raw) as { profile?: unknown; drafts?: unknown };
    const drafts = Array.isArray(parsed.drafts)
      ? parsed.drafts
          .map((item) => sanitizeGigDraft(item))
          .filter((item): item is GigDraft => item !== null)
          .slice(0, GIG_HISTORY_LIMIT)
      : [];
    return { profile: sanitizeVoiceProfile(parsed.profile), drafts };
  } catch {
    return { profile: emptyVoiceProfile(), drafts: [] };
  }
}

function persist(profile: VoiceProfile, drafts: GigDraft[]) {
  localStorage.setItem(
    GIG_STORAGE_KEY,
    JSON.stringify({ version: 1, profile, drafts: drafts.slice(0, GIG_HISTORY_LIMIT) }),
  );
}

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await response.json()) as T & { error?: string };
  if (!response.ok) throw new Error(data.error || "Request failed.");
  return data;
}

export function GigBidsDesk() {
  const { status } = useWorkspace();
  const local = status?.persistence !== "database";
  const [loaded, setLoaded] = useState(local);
  const [profile, setProfile] = useState<VoiceProfile>(() => (local ? loadLocal().profile : emptyVoiceProfile()));
  const [drafts, setDrafts] = useState<GigDraft[]>(() => (local ? loadLocal().drafts : []));
  const [platform, setPlatform] = useState<GigPlatform>("upwork");
  const [jobUrl, setJobUrl] = useState("");
  const [jobText, setJobText] = useState("");
  const [feedUrl, setFeedUrl] = useState("");
  const [feedJobs, setFeedJobs] = useState<FeedJob[]>([]);
  const [feedNote, setFeedNote] = useState("");
  const [active, setActive] = useState<GigDraft | null>(null);
  const [proposal, setProposal] = useState("");
  const [answers, setAnswers] = useState<ScreeningAnswer[]>([]);
  const [bid, setBid] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [copied, setCopied] = useState("");
  const [pending, setPending] = useState<"save" | "draft" | "feed" | "">("");

  useEffect(() => {
    if (local) return;
    let cancel = false;
    (async () => {
      try {
        const [profileRes, draftRes] = await Promise.all([
          fetch("/api/gig-bids/profile"),
          fetch("/api/gig-bids/drafts"),
        ]);
        if (profileRes.status === 401 || draftRes.status === 401) {
          window.location.replace("/login");
          return;
        }
        const profileBody = (await profileRes.json()) as { profile?: unknown; error?: string };
        const draftBody = (await draftRes.json()) as { drafts?: unknown; error?: string };
        if (!profileRes.ok || !draftRes.ok) {
          throw new Error(profileBody.error || draftBody.error || "Could not load Gig Bids.");
        }
        if (cancel) return;
        const nextDrafts = Array.isArray(draftBody.drafts)
          ? draftBody.drafts
              .map((item) => sanitizeGigDraft(item))
              .filter((item): item is GigDraft => item !== null)
          : [];
        setProfile(sanitizeVoiceProfile(profileBody.profile));
        setDrafts(nextDrafts);
        setLoaded(true);
      } catch (caught) {
        if (cancel) return;
        setError(caught instanceof Error ? caught.message : "Could not load Gig Bids.");
        setLoaded(true);
      }
    })();
    return () => {
      cancel = true;
    };
  }, [local]);

  function showDraft(draft: GigDraft, extraNote = "") {
    setActive(draft);
    setProposal(draft.proposal);
    setAnswers(draft.screeningAnswers);
    setBid(draft.suggestedBid);
    setNote([extraNote, draft.notice].filter(Boolean).join(" "));
  }

  async function saveProfile() {
    setError("");
    setSaved("");
    setPending("save");
    const clean = sanitizeVoiceProfile(profile);
    setProfile(clean);
    try {
      if (local) {
        persist(clean, drafts);
        setSaved("Voice profile saved in this browser.");
        return;
      }
      const response = await fetch("/api/gig-bids/profile", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ profile: clean }),
      });
      const data = (await response.json()) as { profile?: unknown; error?: string };
      if (!response.ok) throw new Error(data.error || "Could not save the voice profile.");
      setProfile(sanitizeVoiceProfile(data.profile));
      setSaved("Voice profile saved to your account.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save the voice profile.");
    } finally {
      setPending("");
    }
  }

  async function draftFrom(job?: JobInput) {
    setError("");
    setCopied("");
    const clean = sanitizeVoiceProfile(profile);
    if (!clean.skills.trim() || !clean.rate.trim()) {
      setError("Add your skills and rate first.");
      return;
    }
    setPending("draft");
    try {
      let sourceNote = "";
      let nextJob = job;
      if (!nextJob) {
        const intake = await postJson<{ job: JobInput; note: string }>("/api/gig-bids/intake", {
          url: jobUrl,
          text: jobText,
          platform,
        });
        nextJob = intake.job;
        sourceNote = intake.note;
      }
      const result = await postJson<{ draft: GigDraft }>("/api/gig-bids/draft", {
        profile: clean,
        job: nextJob,
      });
      const draft = sanitizeGigDraft(result.draft);
      if (!draft) throw new Error("The draft came back empty.");
      const nextDrafts = [draft, ...drafts.filter((item) => item.id !== draft.id)].slice(0, GIG_HISTORY_LIMIT);
      setDrafts(nextDrafts);
      setProfile(clean);
      if (local) persist(clean, nextDrafts);
      showDraft(draft, sourceNote);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not draft a proposal.");
    } finally {
      setPending("");
    }
  }

  async function checkFeed() {
    setError("");
    setFeedNote("");
    setPending("feed");
    try {
      const result = await postJson<{ jobs: FeedJob[]; note: string }>("/api/gig-bids/feed", {
        url: feedUrl,
        profile: sanitizeVoiceProfile(profile),
      });
      setFeedJobs(
        (result.jobs ?? []).map((job) => ({
          ...job,
          platform: asPlatform(job.platform),
          fitReasons: Array.isArray(job.fitReasons) ? job.fitReasons.filter((item) => typeof item === "string") : [],
        })),
      );
      setFeedNote(result.note || "");
    } catch (caught) {
      setFeedJobs([]);
      setError(caught instanceof Error ? caught.message : "Could not read that feed.");
    } finally {
      setPending("");
    }
  }

  async function copyText(label: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(label);
    } catch {
      setError("Clipboard was blocked. Select the text and copy it.");
    }
  }

  function updateAnswer(index: number, answer: string) {
    setAnswers((current) => current.map((item, itemIndex) => (itemIndex === index ? { ...item, answer } : item)));
  }

  const limit = PLATFORM_CHAR_LIMIT[active?.platform ?? platform];
  const openUrl = active ? safeHttpUrl(active.jobUrl) : "";
  const screeningText = answers.map((item) => `${item.question}\n${item.answer}`).join("\n\n");

  if (!loaded) return <p className="text-ink-soft">Loading Gig Bids…</p>;

  return (
    <div className="grid gap-6">
      <div>
        <p className="eyebrow">Gig Bids</p>
        <h1 className="display mt-2 text-4xl">Draft the proposal. You hit send.</h1>
        <p className="mt-3 max-w-3xl leading-7 text-ink-soft">
          Paste an Upwork, Thumbtack, or Angi post. Gig Bids scores the fit against your voice profile and
          writes a proposal you copy yourself. It does not log in, scrape behind a login, or submit a bid.
        </p>
      </div>

      <p className="rounded-2xl bg-pine-soft px-4 py-3 text-sm leading-6 text-pine">
        Paste is the main flow. Upwork&apos;s public RSS search feeds are blocked from this server, and this
        app will not log in to read them. A different public RSS or Atom URL can be checked when you click
        the button. Nothing runs in the background.
      </p>

      {error ? (
        <p className="rounded-2xl bg-[#fde8e1] px-4 py-3 text-sm text-clay-deep" role="alert">
          {error}
        </p>
      ) : null}
      {saved ? (
        <p className="text-sm text-pine" role="status">
          {saved}
        </p>
      ) : null}

      <section className="card grid gap-4 p-5">
        <div>
          <h2 className="font-serif text-2xl">Voice profile</h2>
          <p className="mt-1 text-sm text-ink-soft">
            Skills, rate, portfolio links, two or three proposals that won, and the tone you actually use.
            The draft may only use what you put here.
          </p>
        </div>
        <label className="grid gap-1 text-sm font-semibold">
          Skills
          <textarea
            className="field min-h-24 font-normal"
            value={profile.skills}
            onChange={(event) => setProfile({ ...profile, skills: event.target.value })}
            placeholder="Next.js, Postgres, paid search audits"
          />
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          Rate
          <input
            className="field font-normal"
            value={profile.rate}
            onChange={(event) => setProfile({ ...profile, rate: event.target.value })}
            placeholder="$95/hr or $2,400 fixed"
          />
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          Portfolio links
          <textarea
            className="field min-h-20 font-normal"
            value={profile.portfolioLinks}
            onChange={(event) => setProfile({ ...profile, portfolioLinks: event.target.value })}
            placeholder={"https://example.com/case-study\nOne link per line"}
          />
        </label>
        {profile.proposals.map((value, index) => (
          <label key={index} className="grid gap-1 text-sm font-semibold">
            Winning proposal {index + 1}
            <textarea
              className="field min-h-24 font-normal"
              value={value}
              onChange={(event) => {
                const proposals = [...profile.proposals];
                proposals[index] = event.target.value;
                setProfile({ ...profile, proposals });
              }}
              placeholder="Paste a proposal you sent and won. Leave it blank if you don't have one."
            />
          </label>
        ))}
        <label className="grid gap-1 text-sm font-semibold">
          Tone
          <input
            className="field font-normal"
            value={profile.tone}
            onChange={(event) => setProfile({ ...profile, tone: event.target.value })}
            placeholder="Direct, specific, a little dry. No exclamation points."
          />
        </label>
        <button type="button" className="btn btn-primary w-fit" onClick={saveProfile} disabled={pending === "save"}>
          {pending === "save" ? "Saving…" : "Save voice profile"}
        </button>
      </section>

      <section className="card grid gap-4 p-5">
        <div>
          <h2 className="font-serif text-2xl">Job intake</h2>
          <p className="mt-1 text-sm text-ink-soft">
            Paste the post. A public URL is read only when the page is actually public. If the fetch is
            blocked, the text you pasted is used instead.
          </p>
        </div>
        <label className="grid gap-1 text-sm font-semibold">
          Platform
          <select
            className="field font-normal"
            value={platform}
            onChange={(event) => setPlatform(asPlatform(event.target.value))}
          >
            {Object.entries(PLATFORM_LABEL).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          Public job URL, optional
          <input
            className="field font-normal"
            inputMode="url"
            value={jobUrl}
            onChange={(event) => setJobUrl(event.target.value)}
            placeholder="https://…"
          />
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          Job post
          <textarea
            className="field min-h-40 font-normal"
            value={jobText}
            onChange={(event) => setJobText(event.target.value)}
            placeholder={"Title: Next.js marketing site\n\nWe need a rebuild in Next.js and Postgres. Budget $2,000–$3,500.\nHave you shipped a Next.js site?"}
          />
        </label>
        <button type="button" className="btn btn-clay w-fit" onClick={() => void draftFrom()} disabled={pending === "draft"}>
          {pending === "draft" ? "Drafting…" : "Score and draft"}
        </button>
      </section>

      <section className="card grid gap-4 p-5">
        <div>
          <h2 className="font-serif text-2xl">Public feed, optional</h2>
          <p className="mt-1 text-sm leading-6 text-ink-soft">
            Checked only when you ask. If the URL is not a public RSS or Atom feed, this stays empty and
            paste remains the way to draft. Jobs are scored against the voice profile on this page. Open a
            job and submit any proposal yourself.
          </p>
        </div>
        <label className="grid gap-1 text-sm font-semibold">
          Feed URL
          <input
            className="field font-normal"
            inputMode="url"
            value={feedUrl}
            onChange={(event) => setFeedUrl(event.target.value)}
            placeholder="https://example.com/jobs.xml"
          />
        </label>
        <button type="button" className="btn btn-line w-fit" onClick={() => void checkFeed()} disabled={pending === "feed"}>
          {pending === "feed" ? "Checking…" : "Check feed"}
        </button>
        {feedNote ? <p className="text-sm text-ink-soft">{feedNote}</p> : null}
        {feedJobs.length ? (
          <ul className="grid gap-3">
            {feedJobs.map((job) => {
              const href = safeHttpUrl(job.url);
              return (
                <li key={`${job.url}-${job.title}`} className="rounded-2xl border border-line p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-semibold">{job.title}</h3>
                    <p className="text-sm font-semibold">Fit {job.fitScore}/100</p>
                  </div>
                  <p className="mt-1 text-sm text-ink-soft">{job.fitReasons[0]}</p>
                  {job.excerpt ? <p className="mt-2 text-sm leading-6">{job.excerpt.slice(0, 280)}</p> : null}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => {
                        const text = `${job.title}\n\n${job.excerpt}`.trim();
                        if (text.length < 40) {
                          setError("That feed item is too short to draft. Open it and paste the post.");
                          return;
                        }
                        void draftFrom({
                          title: job.title,
                          text,
                          url: href,
                          platform: job.platform,
                        });
                      }}
                    >
                      Draft proposal
                    </button>
                    {href ? (
                      <a className="btn btn-line" href={href} target="_blank" rel="noreferrer">
                        Open job
                      </a>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : null}
      </section>

      {active ? (
        <section className="card grid gap-4 p-5" aria-live="polite">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-sm font-bold tracking-wide text-clay-deep uppercase">
                {PLATFORM_LABEL[active.platform]} · {active.method === "ai" ? "AI draft" : "Template"}
              </p>
              <h2 className="mt-1 font-serif text-3xl">{active.jobTitle}</h2>
            </div>
            <p className="text-right">
              <span className="font-serif text-4xl">{active.fitScore}</span>
              <span className="text-sm text-ink-soft">/100</span>
            </p>
          </div>
          <ul className="grid gap-1 text-sm leading-6 text-ink-soft">
            {active.fitReasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
          {note ? <p className="rounded-2xl bg-warn-soft px-4 py-3 text-sm leading-6 text-brass">{note}</p> : null}
          <label className="grid gap-1 text-sm font-semibold">
            Proposal
            <textarea className="field min-h-56 font-normal" value={proposal} onChange={(event) => setProposal(event.target.value)} />
          </label>
          <p className={`text-xs ${proposal.length > limit ? "text-clay-deep" : "text-ink-soft"}`}>
            {proposal.length} / {limit} characters. {PLATFORM_LIMIT_NOTE[active.platform]}
            {proposal.length > limit ? " Shorten it before you paste." : ""}
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-primary" onClick={() => void copyText("proposal", proposal)}>
              {copied === "proposal" ? "Copied" : "Copy proposal"}
            </button>
            {openUrl ? (
              <a className="btn btn-line" href={openUrl} target="_blank" rel="noreferrer">
                Open job
              </a>
            ) : (
              <p className="self-center text-sm text-ink-soft">No job link on this draft. Open the post yourself.</p>
            )}
          </div>
          <div>
            <h3 className="font-semibold">Screening answers</h3>
            {answers.length === 0 ? (
              <p className="mt-2 text-sm text-ink-soft">No questions ending in a question mark were found in the post.</p>
            ) : (
              <div className="mt-3 grid gap-3">
                {answers.map((item, index) => (
                  <label key={`${item.question}-${index}`} className="grid gap-1 text-sm font-semibold">
                    {item.question}
                    <textarea
                      className="field min-h-20 font-normal"
                      value={item.answer}
                      onChange={(event) => updateAnswer(index, event.target.value)}
                    />
                  </label>
                ))}
                <button type="button" className="btn btn-line w-fit" onClick={() => void copyText("answers", screeningText)}>
                  {copied === "answers" ? "Copied" : "Copy screening answers"}
                </button>
              </div>
            )}
          </div>
          <label className="grid gap-1 text-sm font-semibold">
            Suggested bid
            <input className="field font-normal" value={bid} onChange={(event) => setBid(event.target.value)} />
          </label>
          {active.bidNote ? <p className="text-sm leading-6 text-ink-soft">{active.bidNote}</p> : null}
          <button type="button" className="btn btn-line w-fit" onClick={() => void copyText("bid", bid)}>
            {copied === "bid" ? "Copied" : "Copy bid"}
          </button>
          <p className="text-xs text-ink-soft">You submit this on the marketplace. Gig Bids does not.</p>
        </section>
      ) : null}

      <section className="grid gap-3">
        <h2 className="font-serif text-2xl">Draft history</h2>
        {drafts.length === 0 ? (
          <p className="text-sm text-ink-soft">No drafts yet. They stay with the rest of the workspace.</p>
        ) : (
          <ul className="grid gap-2">
            {drafts.map((draft) => (
              <li key={draft.id}>
                <button type="button" className="card w-full p-4 text-left" onClick={() => showDraft(draft)}>
                  <span className="font-semibold">{draft.jobTitle}</span>
                  <span className="text-sm text-ink-soft">
                    {" "}
                    · Fit {draft.fitScore}/100 · {PLATFORM_LABEL[draft.platform]}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
