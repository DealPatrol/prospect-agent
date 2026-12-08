import { signOut } from "@/lib/auth";
import { error, json, sameOrigin } from "@/lib/http";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return error("Bad origin.", 403);
  await signOut();
  return json({ ok: true });
}
