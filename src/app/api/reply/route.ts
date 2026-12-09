import { suggestReply } from "@/lib/ai";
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
  const reply = typeof body?.reply === "string" ? body.reply.trim() : "";
  if (!prospect || !reply) return error("Paste the reply first.", 400);
  if (reply.length > 4000) return error("That reply is too long to use.", 400);
  const settings = sanitizeSettings(body?.settings);
  const result = await suggestReply(prospect, reply, settings);
  return json(result);
}
