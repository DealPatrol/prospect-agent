export type ExtractedPage = {
  title: string;
  siteName: string;
  description: string;
  h1: string;
  text: string;
};

function decode(value: string): string {
  return value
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

function metaContent(html: string, name: string): string {
  const attr = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const patterns = [
    new RegExp(
      `<meta[^>]+(?:name|property)=["']${attr}["'][^>]+content=["']([^"']+)["'][^>]*>`,
      "i",
    ),
    new RegExp(
      `<meta[^>]+content=["']([^"']+)["'][^>]+(?:name|property)=["']${attr}["'][^>]*>`,
      "i",
    ),
  ];
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match?.[1]) return decode(match[1]);
  }
  return "";
}

export function extractPage(html: string): ExtractedPage {
  const withoutNoise = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<svg[\s\S]*?<\/svg>/gi, " ");
  const title = decode((withoutNoise.match(/<title[^>]*>([\s\S]*?)<\/title>/i) ?? [])[1] ?? "");
  const h1 = decode((withoutNoise.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) ?? [])[1] ?? "");
  const description = metaContent(withoutNoise, "description") || metaContent(withoutNoise, "og:description");
  const siteName = metaContent(withoutNoise, "og:site_name");
  const text = decode(withoutNoise).slice(0, 6000);
  return { title, siteName, description, h1, text };
}

export function summaryFrom(page: ExtractedPage): string {
  if (page.description) return page.description.slice(0, 600);
  const stripped = page.text
    .replace(page.title, " ")
    .replace(page.h1, " ")
    .replace(/\s+/g, " ")
    .trim();
  const sentence = stripped.split(/(?<=[.!?])\s+/)[0]?.trim() ?? "";
  if (sentence.length > 20) return sentence.slice(0, 600);
  if (page.h1 && page.h1 !== page.title) return page.h1.slice(0, 600);
  return "";
}

export function businessNameFrom(page: ExtractedPage): string {
  if (page.siteName) return page.siteName;
  const titled = page.title.split(/\s+[|\-–—]\s+/)[0]?.trim() ?? "";
  if (titled && titled.length <= 80) return titled;
  if (page.h1 && page.h1.length <= 80) return page.h1;
  return titled.slice(0, 80);
}

export function signalsFrom(page: ExtractedPage): string[] {
  const haystack = `${page.title} ${page.description} ${page.text}`;
  const signals: string[] = [];
  const since = haystack.match(/\b(?:since|established|founded|est\.?)\s+(?:in\s+)?((?:19|20)\d{2})\b/i);
  if (since) signals.push(`Page mentions ${since[0].replace(/\s+/g, " ")}`);
  if (/family[-\s]owned/i.test(haystack)) signals.push("Describes the business as family-owned");
  if (/24\s*\/\s*7|around the clock|emergency service/i.test(haystack)) {
    signals.push("Mentions emergency or around-the-clock service");
  }
  const serving = haystack.match(
    /\b(?:serving|located in|based in|proudly serving)\s+([A-Z][A-Za-z0-9 .,'-]{2,48})/,
  );
  if (serving) signals.push(`Public page says ${serving[0].replace(/\s+/g, " ").slice(0, 80)}`);
  if (/\blicen[sc]ed\b/i.test(haystack)) signals.push("Mentions being licensed");
  return signals.slice(0, 5);
}

export function locationFrom(page: ExtractedPage): string {
  const serving = `${page.description} ${page.text}`.match(
    /\b(?:serving|located in|based in|proudly serving)\s+([A-Z][A-Za-z0-9 .,'-]{2,48})/,
  );
  if (!serving) return "";
  return serving[1].replace(/[.,]$/, "").trim().slice(0, 80);
}
