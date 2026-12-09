import { readGigProfile, writeGigProfile } from "@/lib/db/store";
import { sanitizeVoiceProfile } from "@/lib/gigs/profile";
import { asRecord, authed, error, json, readJson, sameOrigin } from "@/lib/http";

export async function GET() {
  const gate = await authed();
  if ("response" in gate) return gate.response;
  const profile = await readGigProfile(gate.user.id);
  return json({ profile });
}

export async function PUT(request: Request) {
  if (!sameOrigin(request)) return error("Bad origin.", 403);
  const gate = await authed();
  if ("response" in gate) return gate.response;
  const body = asRecord(await readJson(request));
  const profile = sanitizeVoiceProfile(body?.profile ?? body);
  const saved = await writeGigProfile(gate.user.id, profile);
  return json({ profile: saved });
}
