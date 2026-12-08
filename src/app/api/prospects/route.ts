import { IMPORT_LIMIT } from "@/lib/constants";
import { insertProspects, listProspects } from "@/lib/db/store";
import { asRecord, authed, error, json, readJson, sameOrigin } from "@/lib/http";
import { createProspect, sanitizeProspect } from "@/lib/prospects";
import type { DraftProspect } from "@/lib/types";

export async function GET() {
  const gate = await authed();
  if ("response" in gate) return gate.response;
  const prospects = await listProspects(gate.user.id);
  return json({ prospects });
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return error("Bad origin.", 403);
  const gate = await authed();
  if ("response" in gate) return gate.response;
  const body = asRecord(await readJson(request));
  const incoming = Array.isArray(body?.prospects) ? body.prospects : [];
  if (!incoming.length) return error("Add at least one prospect.", 400);
  if (incoming.length > IMPORT_LIMIT) {
    return error(`Import up to ${IMPORT_LIMIT} prospects at a time.`, 400);
  }
  const prospects = incoming.map((item) => {
    const record = asRecord(item);
    if (!record) return null;
    const draft: DraftProspect = {
      name: typeof record.name === "string" ? record.name : "",
      title: typeof record.title === "string" ? record.title : "",
      company: typeof record.company === "string" ? record.company : "",
      website: typeof record.website === "string" ? record.website : "",
      linkedinUrl: typeof record.linkedinUrl === "string" ? record.linkedinUrl : "",
      location: typeof record.location === "string" ? record.location : "",
      email: typeof record.email === "string" ? record.email : "",
      source:
        record.source === "csv" ||
        record.source === "linkedin_url" ||
        record.source === "website" ||
        record.source === "manual"
          ? record.source
          : "manual",
    };
    const created = createProspect(draft);
    return sanitizeProspect({ ...created, id: created.id });
  });
  if (prospects.some((item) => !item)) return error("One of those prospects could not be read.", 400);
  const saved = await insertProspects(
    gate.user.id,
    prospects.filter((item): item is NonNullable<typeof item> => item !== null),
  );
  return json({ prospects: saved }, 201);
}
