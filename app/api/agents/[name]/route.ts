import "server-only";
import { runAgent } from "@/lib/ai/agent";
import { complete } from "@/lib/ai/gateway";
import { briefFacts, draftFacts, draftInput, missingFields, reserveQuota } from "@/lib/ai/tools";
import { currentUser } from "@/lib/auth";
import { readState, updateState } from "@/lib/db";
import { today } from "@/lib/today";

export const runtime = "nodejs";
const reply = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { "Cache-Control": "private, no-store", ...headers } });
const limit = (v: string | undefined, d: number) => (Number.isInteger(Number(v)) && Number(v) > 0 ? Number(v) : d);

export async function POST(request: Request, { params }: { params: Promise<{ name: string }> }) {
  const actor = await currentUser();
  if (!actor) return reply({ error: "Unauthorized" }, 401);
  const { name } = await params;
  if (name !== "hazard-draft" && name !== "brief") return reply({ error: "Not found" }, 404);
  if (!request.headers.get("content-type")?.startsWith("application/json")) return reply({ error: "JSON only" }, 415);
  if (name === "hazard-draft" ? actor.role !== "employee" : actor.role !== "officer" && actor.role !== "supervisor") return reply({ error: "Forbidden" }, 403);

  let draft: ReturnType<typeof draftInput> | undefined;
  try {
    if (name === "hazard-draft") draft = draftInput(await request.json());
  } catch {
    return reply({ error: "Write an observation first" }, 400);
  }
  const facts = draft ? draftFacts(draft) : briefFacts(actor, await readState(), today());

  if (facts.length && process.env.AI_AGENTS_ENABLED === "true") {
    const ok = await updateState((s) => reserveQuota(s, actor.id, today(), limit(process.env.AI_PER_USER_DAILY_LIMIT, 5), limit(process.env.AI_GLOBAL_DAILY_LIMIT, 30)));
    if (!ok) return reply({ error: "Daily AI limit reached" }, 429, { "Retry-After": "3600" });
  }

  const result = await runAgent({
    task: draft
      ? "Write a neutral hazard report draft in summary, using only what was observed. In suggestions list missing information. Do not state severity, give safety or medical advice, or propose actions to remove danger. Keep unknown values unknown."
      : "Summarise the administrative follow-ups in order of recorded due date. Draft short follow-up task descriptions. Do not judge risk, give clearance, approve or close anything.",
    read: async () => facts,
    complete,
  });
  // The fallback is built by code and is labelled in the UI.
  if (draft && result.mode === "fallback") {
    result.output = { summary: draft.observation, suggestions: missingFields(draft).map((text) => ({ text, evidenceIds: ["E4"] })) };
  }
  await updateState((s) => { s.runs = [{ actorId: actor.id, name, mode: result.mode, model: result.model, at: result.generatedAt }, ...s.runs].slice(0, 100); });
  return reply(result);
}
