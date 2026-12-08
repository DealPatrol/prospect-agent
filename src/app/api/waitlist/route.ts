import { plans } from "@/config/brand";
import { addWaitlist } from "@/lib/db/store";
import { databaseConfigured } from "@/lib/db";
import { asRecord, error, isEmail, json, readJson, sameOrigin } from "@/lib/http";

const PLAN_IDS = new Set(plans.map((plan) => plan.id));

export async function POST(request: Request) {
  if (!sameOrigin(request)) return error("Bad origin.", 403);
  const body = asRecord(await readJson(request));
  if (typeof body?.company_website === "string" && body.company_website.trim()) {
    return json({ ok: true, persisted: "browser" });
  }
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const plan = typeof body?.plan === "string" ? body.plan : "starter";
  if (!isEmail(email)) return error("Enter a valid email.", 400);
  if (!PLAN_IDS.has(plan as "starter" | "pro")) return error("Choose a plan.", 400);
  if (!databaseConfigured()) return json({ ok: true, persisted: "browser" });
  try {
    await addWaitlist(email, plan);
    return json({ ok: true, persisted: "database" });
  } catch (caught) {
    console.error("waitlist failed", caught instanceof Error ? caught.name : "unknown");
    return error("Could not save that email. Try again in a moment.", 500);
  }
}
