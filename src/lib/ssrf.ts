import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

import { isLinkedInUrl, normalizeUrlCandidate } from "./linkedin";

export class PublicUrlError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PublicUrlError";
  }
}

export function isPrivateIp(address: string): boolean {
  const ip = address.toLowerCase().replace(/^\[|\]$/g, "");
  const mapped = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return isPrivateIp(mapped[1]);
  if (ip.includes(":")) {
    if (ip === "::1" || ip === "::") return true;
    if (ip.startsWith("fc") || ip.startsWith("fd")) return true;
    if (ip.startsWith("fe8") || ip.startsWith("fe9") || ip.startsWith("fea") || ip.startsWith("feb")) {
      return true;
    }
    return false;
  }
  const parts = ip.split(".").map((part) => Number(part));
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a >= 224) return true;
  return false;
}

function blockedHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  if (!host) return true;
  if (host === "localhost" || host.endsWith(".localhost")) return true;
  if (host.endsWith(".local") || host.endsWith(".internal") || host.endsWith(".localdomain")) return true;
  if (host === "metadata.google.internal" || host === "metadata.google") return true;
  return false;
}

export async function assertPublicWebsite(url: URL): Promise<void> {
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new PublicUrlError("Only public http(s) websites can be read.");
  }
  if (url.username || url.password) {
    throw new PublicUrlError("Links with a username or password are not read.");
  }
  if (url.port && url.port !== "80" && url.port !== "443") {
    throw new PublicUrlError("Only public websites on ports 80 and 443 can be read.");
  }
  if (isLinkedInUrl(url.toString())) {
    throw new PublicUrlError(
      "LinkedIn profiles are not fetched. Open the profile yourself when you send the note.",
    );
  }
  if (blockedHostname(url.hostname)) {
    throw new PublicUrlError("That address is not a public website.");
  }
  if (isIP(url.hostname)) {
    if (isPrivateIp(url.hostname)) {
      throw new PublicUrlError("That address is not a public website.");
    }
    return;
  }
  let records: { address: string }[];
  try {
    records = await lookup(url.hostname, { all: true, verbatim: true });
  } catch {
    throw new PublicUrlError("That hostname did not resolve.");
  }
  if (!records.length || records.some((record) => isPrivateIp(record.address))) {
    throw new PublicUrlError("That address is not a public website.");
  }
}

export type FetchedPage = { finalUrl: string; html: string } | { skipped: string };

export async function fetchPublicPage(rawUrl: string): Promise<FetchedPage> {
  const normalized = normalizeUrlCandidate(rawUrl);
  let current: URL;
  try {
    current = new URL(normalized);
  } catch {
    return { skipped: "That doesn't look like a public website address." };
  }
  if (isLinkedInUrl(current.toString())) {
    return {
      skipped:
        "LinkedIn was not opened. The profile URL is saved so you can open it yourself. Add a company website if you want a public-page enrichment.",
    };
  }

  for (let hop = 0; hop < 3; hop += 1) {
    try {
      await assertPublicWebsite(current);
    } catch (error) {
      const message = error instanceof Error ? error.message : "That address is not a public website.";
      return { skipped: message };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(current, {
        redirect: "manual",
        signal: controller.signal,
        headers: {
          accept: "text/html,application/xhtml+xml;q=0.9,text/plain;q=0.8",
          "user-agent": "ProspectAgent/1.0 (public company page enrichment)",
        },
      });
      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get("location");
        if (!location) return { skipped: "The site redirected without a destination." };
        current = new URL(location, current);
        continue;
      }
      if (!response.ok) return { skipped: `The site responded with HTTP ${response.status}.` };
      const type = response.headers.get("content-type") ?? "";
      if (type && !/text\/html|application\/xhtml\+xml|text\/plain/i.test(type)) {
        return { skipped: "That address did not return an HTML page." };
      }
      const buffer = await response.arrayBuffer();
      if (buffer.byteLength > 1_500_000) return { skipped: "The page was too large to read." };
      const html = new TextDecoder("utf-8", { fatal: false }).decode(buffer);
      return { finalUrl: current.toString(), html };
    } catch (error) {
      if (error instanceof PublicUrlError) return { skipped: error.message };
      return { skipped: "The public page could not be reached." };
    } finally {
      clearTimeout(timer);
    }
  }

  return { skipped: "The site redirected too many times." };
}
