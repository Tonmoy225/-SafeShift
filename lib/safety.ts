import { users, type Hazard, type User } from "./domain.ts";

export type Permit = { id: string; siteId: string; requesterId: string; type: string; details: string; status: "pending" | "approved" | "rejected"; approverId?: string };
export type Inspection = { id: string; siteId: string; item: string; dueDate: string; status: "pending" | "done"; doneBy?: string };
export type Training = { id: string; siteId: string; userId: string; course: string; expiresOn: string };
export type AgentRun = { actorId: string; name: string; mode: string; model?: string; at: string };
export type State = { hazards: Hazard[]; permits: Permit[]; inspections: Inspection[]; training: Training[]; quota: Record<string, number>; runs: AgentRun[] };

export const emptyState = (): State => ({ hazards: [], permits: [], inspections: [], training: [], quota: {}, runs: [] });
export const permitTypes = ["Hot work", "Work at height", "Electrical isolation"];
export const nameOf = (id: string) => users.find((u) => u.id === id)?.name ?? id;

function text(value: unknown, label: string, max: number) {
  const v = typeof value === "string" ? value.trim() : "";
  if (!v || v.length > max) throw new Error(label + " is required (max " + max + " characters)");
  return v;
}
function date(value: unknown) {
  const v = text(value, "Date", 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) throw new Error("Invalid date");
  return v;
}
function sameSite(actor: User, record: { siteId: string }) {
  if (actor.siteId !== record.siteId) throw new Error("Record belongs to another site");
}

export function requestPermit(actor: User, input: Record<string, unknown>, id: string): Permit {
  if (actor.role === "admin") throw new Error("Admin cannot request permits");
  const type = text(input.type, "Permit type", 60);
  if (!permitTypes.includes(type)) throw new Error("Unknown permit type");
  return { id, siteId: actor.siteId, requesterId: actor.id, type, details: text(input.details, "Details", 500), status: "pending" };
}
export function decidePermit(actor: User, permit: Permit, decision: unknown): Permit {
  if (actor.role !== "officer" && actor.role !== "supervisor") throw new Error("Not allowed to decide permits");
  sameSite(actor, permit);
  if (permit.requesterId === actor.id) throw new Error("You cannot approve your own request");
  if (permit.status !== "pending") throw new Error("Permit already decided");
  if (decision !== "approved" && decision !== "rejected") throw new Error("Invalid decision");
  return { ...permit, status: decision, approverId: actor.id };
}
export function scheduleInspection(actor: User, input: Record<string, unknown>, id: string): Inspection {
  if (actor.role !== "officer") throw new Error("Only a safety officer can schedule inspections");
  return { id, siteId: actor.siteId, item: text(input.item, "Checklist item", 200), dueDate: date(input.dueDate), status: "pending" };
}
export function completeInspection(actor: User, inspection: Inspection): Inspection {
  if (actor.role !== "officer" && actor.role !== "supervisor") throw new Error("Not allowed to complete inspections");
  sameSite(actor, inspection);
  if (inspection.status !== "pending") throw new Error("Inspection already completed");
  return { ...inspection, status: "done", doneBy: actor.id };
}
export function addTraining(actor: User, input: Record<string, unknown>, id: string): Training {
  if (actor.role !== "admin" && actor.role !== "officer") throw new Error("Not allowed to record training");
  const user = users.find((u) => u.id === input.userId && u.siteId === actor.siteId);
  if (!user) throw new Error("Unknown user");
  return { id, siteId: actor.siteId, userId: user.id, course: text(input.course, "Course", 100), expiresOn: date(input.expiresOn) };
}

export const requiredCourse: Record<string, string> = { "Hot work": "Fire safety", "Work at height": "Height safety", "Electrical isolation": "Electrical safety" };
export const courses = [...Object.values(requiredCourse), "General induction"];

// Compares records only. It never approves or clears work.
export function readiness(permit: Permit, training: Training[], day: string): { ok: boolean; text: string } {
  const course = requiredCourse[permit.type];
  const records = training.filter((t) => t.siteId === permit.siteId && t.userId === permit.requesterId && t.course === course);
  if (records.some((t) => t.expiresOn >= day)) return { ok: true, text: course + " training is recorded and valid" };
  return { ok: false, text: course + (records.length ? " training has expired" : " training is not recorded") };
}
