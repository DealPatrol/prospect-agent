import { getUserFromSession } from "@/lib/auth";
import { databaseConfigured } from "@/lib/db";
import { readJobSource } from "@/lib/gigs/fetch";
import { asPlatform } from "@/lib/gigs/profile";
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
  const result = await readJobSource({
    url: typeof body?.url === "string" ? body.url : "",
    text: typeof body?.text === "string" ? body.text : "",
    platform: asPlatform(body?.platform),
  });
  if ("error" in result) return error(result.error, 422);
  return json(result);
}
