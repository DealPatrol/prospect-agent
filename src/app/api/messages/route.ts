import { writeMessages } from "@/lib/ai";
import { getUserFromSession } from "@/lib/auth";
import { databaseConfigured } from "@/lib/db";
import { asRecord, error, json, readJson, sameOrigin } from "@/lib/http";
import { sanitizeProspect, sanitizeSettings } from "@/lib/prospects";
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
  const prospect = sanitizeProspect(body?.prospect);
  if (!prospect) return error("Missing prospect.", 400);
  const settings = sanitizeSettings(body?.settings);
  const messages = await writeMessages(prospect, settings);
  return json({ messages });
}
