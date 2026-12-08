export type BookingKind = "calendly" | "cal.com" | "other" | "invalid" | "empty";

export function bookingKind(value: string): BookingKind {
  const trimmed = value.trim();
  if (!trimmed) return "empty";
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "https:") return "invalid";
    const host = url.hostname.toLowerCase().replace(/\.$/, "");
    if (host === "calendly.com" || host.endsWith(".calendly.com")) return "calendly";
    if (host === "cal.com" || host.endsWith(".cal.com")) return "cal.com";
    return "other";
  } catch {
    return "invalid";
  }
}

export function insertBookingLink(text: string, url: string, max?: number): string {
  const link = url.trim();
  const body = text.trim();
  if (!link) return body;
  if (body.includes(link)) return body;
  const next = body ? `${body}\n\n${link}` : link;
  if (max && next.length > max) return body;
  return next;
}
