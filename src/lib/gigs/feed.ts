import { safeHttpUrl } from "./profile";

export type FeedItem = {
  title: string;
  url: string;
  excerpt: string;
};

function stripHtml(value: string): string {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (_, code: string) => {
      const point = Number(code);
      return point > 0 && point < 0x10ffff ? String.fromCodePoint(point) : "";
    })
    .replace(/\s+/g, " ")
    .trim();
}

function tag(block: string, name: string): string {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = block.match(new RegExp(`<${escaped}\\b[^>]*>([\\s\\S]*?)</${escaped}>`, "i"));
  if (!match?.[1]) return "";
  const inner = match[1].trim();
  const cdata = inner.match(/^<!\[CDATA\[([\s\S]*?)\]\]>$/);
  return stripHtml(cdata ? cdata[1] : inner);
}

function itemLink(block: string): string {
  const textLink = tag(block, "link");
  if (/^https?:\/\//i.test(textLink)) return textLink;
  const patterns = [
    /<atom:link\b[^>]*rel=["']alternate["'][^>]*href=["']([^"']+)["'][^>]*\/?>/i,
    /<link\b[^>]*rel=["']alternate["'][^>]*href=["']([^"']+)["'][^>]*\/?>/i,
    /<atom:link\b[^>]*href=["']([^"']+)["'][^>]*rel=["']alternate["'][^>]*\/?>/i,
    /<link\b[^>]*href=["']([^"']+)["'][^>]*rel=["']alternate["'][^>]*\/?>/i,
    /<link\b[^>]*href=["']([^"']+)["'][^>]*\/?>/i,
  ];
  for (const pattern of patterns) {
    const match = block.match(pattern);
    if (match?.[1] && /^https?:\/\//i.test(match[1])) return stripHtml(match[1]);
  }
  const guid = tag(block, "guid");
  return /^https?:\/\//i.test(guid) ? guid : "";
}

function blocks(xml: string, name: string): string[] {
  const re = new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)</${name}>`, "gi");
  return [...xml.matchAll(re)].map((match) => match[1] ?? "");
}

export function looksLikeFeed(body: string): boolean {
  return /<(rss|feed|channel)\b/i.test(body.slice(0, 4000));
}

export function parseFeed(xml: string): FeedItem[] {
  const entries = blocks(xml, "item");
  const source = entries.length ? entries : blocks(xml, "entry");
  const items: FeedItem[] = [];
  for (const block of source) {
    const title = tag(block, "title");
    if (!title) continue;
    const excerpt = (
      tag(block, "content:encoded") ||
      tag(block, "description") ||
      tag(block, "summary") ||
      tag(block, "content")
    ).slice(0, 1500);
    items.push({
      title: title.slice(0, 180),
      url: safeHttpUrl(itemLink(block)),
      excerpt,
    });
    if (items.length >= 20) break;
  }
  return items;
}
