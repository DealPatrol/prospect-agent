import { getUserFromSession } from "@/lib/auth";
import { databaseConfigured } from "@/lib/db";
import { readPublicFeed } from "@/lib/gigs/fetch";
import { sanitizeVoiceProfile } from "@/lib/gigs/profile";
import { asRecord, error, json, readJson, sameOrigin } from "@/lib/http";
import { enforceFetchLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const limited = enforceFetchLimit(request);
  if (limited) return limited;
  if (!sameOrigin(request)) return error("Bad origin.", 403);
  if (databaseConfigured()) {
    const user = await getUserFromSession();
    if (!user) return error("Sign in required.", 401);
  }
  const body = asRecord(await readJson(request));
  const url = typeof body?.url === "string" ? body.url.trim() : "";
  if (!url) return error("Paste a public RSS or Atom URL.", 400);
  const result = await readPublicFeed(url, sanitizeVoiceProfile(body?.profile));
  if ("error" in result) return error(result.error, 422);
  return json(result);
}
