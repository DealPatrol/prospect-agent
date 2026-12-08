import { patchProspect, removeProspect } from "@/lib/db/store";
import { authed, error, json, readJson, sameOrigin } from "@/lib/http";
import { prospectPatch } from "@/lib/prospects";

export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return error("Bad origin.", 403);
  const gate = await authed();
  if ("response" in gate) return gate.response;
  const { id } = await ctx.params;
  const patch = prospectPatch(await readJson(request));
  if (!patch) return error("Nothing to update.", 400);
  const prospect = await patchProspect(gate.user.id, id, patch);
  if (!prospect) return error("Prospect not found.", 404);
  return json({ prospect });
}

export async function DELETE(request: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return error("Bad origin.", 403);
  const gate = await authed();
  if ("response" in gate) return gate.response;
  const { id } = await ctx.params;
  const removed = await removeProspect(gate.user.id, id);
  if (!removed) return error("Prospect not found.", 404);
  return json({ ok: true });
}
