// Read tools: scoped facts only, with run-local evidence IDs.
import { visibleHazards, type User } from "../domain.ts";
import type { State } from "../safety.ts";
import type { Evidence } from "./agent.ts";

export const redact = (v: string) => v.replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "[email]").replace(/\+?\d[\d\s-]{7,}\d/g, "[number]");

export function draftInput(input: Record<string, unknown>) {
  const clean = (v: unknown, max: number) => (typeof v === "string" ? redact(v.trim()).slice(0, max) : "");
  const observation = clean(input.observation, 500);
  if (!observation) throw new Error("Write an observation first");
  return { observation, location: clean(input.location, 120), time: clean(input.time, 40) };
}
export function missingFields(i: { location: string; time: string }) {
  return [!i.location && "Location is unknown", !i.time && "Time observed is unknown", "Photo evidence is not recorded"].filter(Boolean) as string[];
}
export function draftFacts(i: ReturnType<typeof draftInput>): Evidence[] {
  return [
    { id: "E1", text: "Observation: " + i.observation },
    { id: "E2", text: "Location: " + (i.location || "unknown") },
    { id: "E3", text: "Time observed: " + (i.time || "unknown") },
    { id: "E4", text: "Required report fields: title, location, what was observed. Missing: " + missingFields(i).join("; ") },
  ];
}
export function briefFacts(actor: User, state: State, today: string): Evidence[] {
  if (actor.role !== "officer" && actor.role !== "supervisor") throw new Error("Only officers and supervisors can generate this brief");
  const items: { due: string; text: string }[] = [];
  for (const h of visibleHazards(actor, state.hazards)) {
    if (h.action) items.push({ due: h.action.dueDate, text: `${h.action.dueDate < today ? "OVERDUE" : "Due"} ${h.action.dueDate}: corrective task "${redact(h.action.task)}"` });
    else items.push({ due: today, text: `Unassigned open hazard: "${redact(h.title)}"` });
  }
  for (const i of state.inspections) {
    if (i.siteId === actor.siteId && i.status === "pending") items.push({ due: i.dueDate, text: `${i.dueDate < today ? "OVERDUE" : "Pending"} inspection due ${i.dueDate}: "${redact(i.item)}"` });
  }
  return items.sort((a, b) => a.due.localeCompare(b.due)).slice(0, 12).map((x, n) => ({ id: "E" + (n + 1), text: x.text }));
}
export function reserveQuota(state: State, userId: string, day: string, perUser: number, global: number) {
  const mine = day + ":" + userId, all = day + ":*";
  if ((state.quota[mine] ?? 0) >= perUser || (state.quota[all] ?? 0) >= global) return false;
  state.quota = Object.fromEntries(Object.entries(state.quota).filter(([k]) => k.startsWith(day)));
  state.quota[mine] = (state.quota[mine] ?? 0) + 1;
  state.quota[all] = (state.quota[all] ?? 0) + 1;
  return true;
}
