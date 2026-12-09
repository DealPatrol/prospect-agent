import { extractPage } from "../html";
import { isLinkedInUrl, normalizeUrlCandidate } from "../linkedin";
import { assertPublicWebsite, PublicUrlError } from "../ssrf";
import { looksLikeFeed, parseFeed, type FeedItem } from "./feed";
import { scoreFit } from "./fit";
import {
  blockedPageReason,
  cleanJobTitle,
  JOB_TEXT_MAX,
  marketplaceOf,
  platformFromUrl,
  safeHttpUrl,
  titleFromPaste,
  unsafeJobUrlReason,
  type GigPlatform,
  type JobInput,
  type VoiceProfile,
} from "./profile";

const TIMEOUT_MS = 8000;
const MAX_BYTES = 1_500_000;

export type FetchedText = { finalUrl: string; body: string; contentType: string } | { skipped: string };

function marketName(platform: GigPlatform | null): string {
  if (platform === "upwork") return "Upwork";
  if (platform === "thumbtack") return "Thumbtack";
  if (platform === "angi") return "Angi";
  return "The site";
}

export async function fetchPublicText(rawUrl: string): Promise<FetchedText> {
  const normalized = normalizeUrlCandidate(rawUrl);
  if (isLinkedInUrl(normalized)) {
    return { skipped: "LinkedIn was not opened. Paste the job text. This app does not log in or automate LinkedIn." };
  }
  let current: URL;
  try {
    current = new URL(normalized);
  } catch {
    return { skipped: "That doesn't look like a public website address." };
  }
  const blocked = unsafeJobUrlReason(current.toString());
  if (blocked) return { skipped: blocked };

  for (let hop = 0; hop < 3; hop += 1) {
    try {
      await assertPublicWebsite(current);
    } catch (error) {
      const message = error instanceof PublicUrlError ? error.message : "That address is not a public website.";
      return { skipped: message };
    }
    const hopBlock = unsafeJobUrlReason(current.toString());
    if (hopBlock) return { skipped: hopBlock };

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const response = await fetch(current, {
        redirect: "manual",
        signal: controller.signal,
        headers: {
          accept: "text/html,application/xhtml+xml,application/xml,text/xml,application/rss+xml,application/atom+xml,text/plain;q=0.8",
          "user-agent": "ProspectAgent/1.0 (public job text or feed; no login)",
        },
      });
      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get("location");
        if (!location) return { skipped: "The site redirected without a destination." };
        current = new URL(location, current);
        continue;
      }
      if (response.status === 401 || response.status === 403) {
        const market = marketplaceOf(current.hostname);
        if (market) {
          return {
            skipped: `${marketName(market)} blocked the fetch (HTTP ${response.status}). Paste the job text. This app does not log in to get past that.`,
          };
        }
        return { skipped: `The site responded with HTTP ${response.status}.` };
      }
      if (!response.ok) return { skipped: `The site responded with HTTP ${response.status}.` };
      const type = response.headers.get("content-type") ?? "";
      if (type && !/text\/html|application\/xhtml|text\/plain|xml|rss|atom/i.test(type)) {
        return { skipped: "That address did not return a page or a feed." };
      }
      const buffer = await response.arrayBuffer();
      if (buffer.byteLength > MAX_BYTES) return { skipped: "The page was too large to read." };
      const body = new TextDecoder("utf-8", { fatal: false }).decode(buffer);
      return { finalUrl: current.toString(), body, contentType: type };
    } catch (error) {
      if (error instanceof PublicUrlError) return { skipped: error.message };
      return { skipped: "The public page could not be reached." };
    } finally {
      clearTimeout(timer);
    }
  }
  return { skipped: "The site redirected too many times." };
}

export async function readJobSource(input: {
  url: string;
  text: string;
  platform: GigPlatform;
}): Promise<{ job: JobInput; note: string } | { error: string }> {
  const text = input.text.trim().slice(0, JOB_TEXT_MAX);
  const textIsUrl = !input.url.trim() && text.length <= 500 && /^https?:\/\//i.test(text);
  const urlRaw = input.url.trim() || (textIsUrl ? text : "");
  const pasted = textIsUrl ? "" : text;

  if (!urlRaw) {
    if (pasted.length < 40) {
      return { error: "Paste the job post (a few sentences at least), or a public URL." };
    }
    return {
      job: { title: titleFromPaste(pasted), text: pasted, url: "", platform: input.platform },
      note: "",
    };
  }

  const normalized = normalizeUrlCandidate(urlRaw);
  const fetched = await fetchPublicText(normalized);
  if (!("skipped" in fetched)) {
    if (looksLikeFeed(fetched.body)) {
      if (pasted.length >= 40) {
        return {
          job: {
            title: titleFromPaste(pasted),
            text: pasted,
            url: safeHttpUrl(fetched.finalUrl),
            platform: platformFromUrl(fetched.finalUrl) ?? input.platform,
          },
          note: "That URL is a feed, not one job. Using the text you pasted. Nothing was submitted.",
        };
      }
      return {
        error: "That URL looks like a feed, not one job. Use the public feed check, or paste a single post.",
      };
    }
    const page = extractPage(fetched.body);
    const combined = [page.h1, page.description, page.text].filter(Boolean).join("\n\n").replace(/\s+\n/g, "\n").slice(0, JOB_TEXT_MAX);
    const blocked = blockedPageReason(page.title, combined);
    if (!blocked && combined.trim().length >= 80) {
      return {
        job: {
          title: cleanJobTitle(page.h1 || page.title || titleFromPaste(pasted)),
          text: combined.trim(),
          url: safeHttpUrl(fetched.finalUrl),
          platform: platformFromUrl(fetched.finalUrl) ?? input.platform,
        },
        note: "Read the public page. If the post is missing, paste the text. Nothing was submitted.",
      };
    }
    const why = blocked || "The public page did not include enough job text.";
    if (pasted.length >= 40) {
      return {
        job: {
          title: titleFromPaste(pasted),
          text: pasted,
          url: safeHttpUrl(fetched.finalUrl),
          platform: platformFromUrl(fetched.finalUrl) ?? input.platform,
        },
        note: `${why} Using the text you pasted.`,
      };
    }
    return { error: why };
  }

  if (pasted.length >= 40) {
    const url = safeHttpUrl(normalizeUrlCandidate(urlRaw));
    return {
      job: {
        title: titleFromPaste(pasted),
        text: pasted,
        url,
        platform: (url && platformFromUrl(url)) || input.platform,
      },
      note: `${fetched.skipped} Using the text you pasted.`,
    };
  }
  return { error: fetched.skipped };
}

export type ScoredFeedJob = FeedItem & {
  platform: GigPlatform;
  fitScore: number;
  fitReasons: string[];
};

export async function readPublicFeed(
  rawUrl: string,
  profile: VoiceProfile,
): Promise<{ jobs: ScoredFeedJob[]; note: string } | { error: string }> {
  const fetched = await fetchPublicText(rawUrl);
  if ("skipped" in fetched) return { error: fetched.skipped };
  if (!looksLikeFeed(fetched.body)) {
    const page = extractPage(fetched.body);
    const blocked = blockedPageReason(page.title, page.text);
    return {
      error:
        blocked ||
        "That address did not return an RSS or Atom feed. Paste the job instead. Upwork's public search feeds are often blocked, and this app will not log in to read them.",
    };
  }
  const platformFallback = platformFromUrl(fetched.finalUrl) ?? "other";
  const jobs = parseFeed(fetched.body).map((item) => {
    const platform = (item.url && platformFromUrl(item.url)) || platformFallback;
    const fit = scoreFit(profile, { title: item.title, text: item.excerpt });
    return { ...item, platform, fitScore: fit.score, fitReasons: fit.reasons };
  });
  jobs.sort((a, b) => b.fitScore - a.fitScore);
  if (!jobs.length) {
    return { jobs: [], note: "The feed returned no jobs. Paste a post instead." };
  }
  return {
    jobs,
    note: "Checked just now. Nothing is polled in the background, and nothing was submitted.",
  };
}
