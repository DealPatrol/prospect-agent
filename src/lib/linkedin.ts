export function normalizeUrlCandidate(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[\w.-]+\.[a-z]{2,}([/:?#].*)?$/i.test(trimmed)) return `https://${trimmed}`;
  return trimmed;
}

export function isLinkedInUrl(value: string): boolean {
  try {
    const url = new URL(normalizeUrlCandidate(value));
    const host = url.hostname.toLowerCase().replace(/\.$/, "");
    return (
      host === "linkedin.com" ||
      host.endsWith(".linkedin.com") ||
      host === "lnkd.in" ||
      host.endsWith(".lnkd.in")
    );
  } catch {
    return false;
  }
}

export function canonicalLinkedInUrl(value: string): string {
  try {
    const url = new URL(normalizeUrlCandidate(value));
    url.hash = "";
    url.search = "";
    return url.toString();
  } catch {
    return value.trim();
  }
}

/** Guess a display name from a public /in/ slug. This does not contact LinkedIn. */
export function nameFromLinkedInUrl(value: string): string {
  try {
    const url = new URL(normalizeUrlCandidate(value));
    const parts = url.pathname.split("/").filter(Boolean);
    const person = parts.indexOf("in");
    const slug = person >= 0 ? parts[person + 1] : "";
    if (!slug) return "";
    const words = decodeURIComponent(slug)
      .split("-")
      .map((part) => part.trim())
      .filter((part) => part && !/\d/.test(part) && part.length > 1);
    if (!words.length) return "";
    return words
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(" ");
  } catch {
    return "";
  }
}
