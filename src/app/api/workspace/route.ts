import { readSettings, writeSettings } from "@/lib/db/store";
import { asRecord, authed, error, json, readJson, sameOrigin } from "@/lib/http";
import { sanitizeSettings } from "@/lib/prospects";

export async function GET() {
  const gate = await authed();
  if ("response" in gate) return gate.response;
  const settings = await readSettings(gate.user.id);
  return json({ settings });
}

export async function PUT(request: Request) {
  if (!sameOrigin(request)) return error("Bad origin.", 403);
  const gate = await authed();
  if ("response" in gate) return gate.response;
  const body = asRecord(await readJson(request));
  const settings = sanitizeSettings(body?.settings ?? body);
  const saved = await writeSettings(gate.user.id, settings);
  return json({ settings: saved });
}
