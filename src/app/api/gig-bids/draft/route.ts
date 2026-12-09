import { getUserFromSession } from "@/lib/auth";
import { databaseConfigured } from "@/lib/db";
import { insertGigDraft, writeGigProfile } from "@/lib/db/store";
import { profileReady, sanitizeJob, sanitizeVoiceProfile, type GigDraft } from "@/lib/gigs/profile";
import { composeGigDraft } from "@/lib/gigs/write";
import { asRecord, error, json, readJson, sameOrigin } from "@/lib/http";
import { enforceAiLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const limited = enforceAiLimit(request);
  if (limited) return limited;
  if (!sameOrigin(request)) return error("Bad origin.", 403);
  const user = databaseConfigured() ? await getUserFromSession() : null;
  if (databaseConfigured() && !user) return error("Sign in required.", 401);

  const body = asRecord(await readJson(request));
  const profile = sanitizeVoiceProfile(body?.profile);
  if (!profileReady(profile)) return error("Add your skills and rate first.", 400);
  const job = sanitizeJob(body?.job);
  if (!job) return error("Paste a job post before drafting.", 400);

  const composed = await composeGigDraft(profile, job);
  let draft: GigDraft = {
    ...composed,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };

  if (user) {
    try {
      await writeGigProfile(user.id, profile);
      draft = await insertGigDraft(user.id, draft);
    } catch (caught) {
      console.error("gig draft save failed", caught instanceof Error ? caught.name : "unknown");
      draft = {
        ...draft,
        notice: [draft.notice, "The draft was not saved on the server. Copy it now if you want to keep it."]
          .filter(Boolean)
          .join(" "),
      };
    }
  }

  return json({ draft });
}
