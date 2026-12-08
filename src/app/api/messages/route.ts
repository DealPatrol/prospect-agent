import { writeMessages } from "@/lib/ai";
import { getUserFromSession } from "@/lib/auth";
import { databaseConfigured } from "@/lib/db";
import { asRecord, error, json, readJson, sameOrigin } from "@/lib/http";
import { sanitizeProspect, sanitizeSettings } from "@/lib/prospects";

export async function POST(request: Request) {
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
