import { getUserFromSession } from "@/lib/auth";
import { databaseConfigured } from "@/lib/db";
import { enrichFromPublicWeb } from "@/lib/enrich";
import { asRecord, error, json, readJson, sameOrigin } from "@/lib/http";
import { enforceAiLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const limited = enforceAiLimit(request);
  if (limited) return limited;
  if (!sameOrigin(request)) return error("Bad origin.", 403);
  if (databaseConfigured()) {
    const user = await getUserFromSession();
    if (!user) return error("Sign in required.", 401);
  }
  const body = asRecord(await readJson(request));
  const prospect = asRecord(body?.prospect);
  if (!prospect) return error("Missing prospect.", 400);
  const result = await enrichFromPublicWeb({
    name: typeof prospect.name === "string" ? prospect.name : "",
    company: typeof prospect.company === "string" ? prospect.company : "",
    website: typeof prospect.website === "string" ? prospect.website : "",
    linkedinUrl: typeof prospect.linkedinUrl === "string" ? prospect.linkedinUrl : "",
    location: typeof prospect.location === "string" ? prospect.location : "",
  });
  return json(result);
}
