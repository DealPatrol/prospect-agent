import { listGigDrafts } from "@/lib/db/store";
import { authed, json } from "@/lib/http";

export async function GET() {
  const gate = await authed();
  if ("response" in gate) return gate.response;
  const drafts = await listGigDrafts(gate.user.id);
  return json({ drafts });
}
