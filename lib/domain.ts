export type Role = "admin" | "officer" | "supervisor" | "employee";
export type User = { id: string; name: string; role: Role; siteId: string };
export type Hazard = {
  id: string; siteId: string; reporterId: string; title: string; location: string;
  description: string; status: "open" | "assigned"; createdAt: string;
  action?: { task: string; assigneeId: string; dueDate: string; assignedBy: string };
};

export const users: User[] = [
  { id: "admin", name: "Demo Admin", role: "admin", siteId: "site-a" },
  { id: "officer", name: "Demo Safety Officer", role: "officer", siteId: "site-a" },
  { id: "supervisor", name: "Demo Supervisor", role: "supervisor", siteId: "site-a" },
  { id: "employee", name: "Demo Employee", role: "employee", siteId: "site-a" },
];

function text(value: unknown, label: string, max: number): string {
  const v = typeof value === "string" ? value.trim() : "";
  if (!v || v.length > max) throw new Error(label + " is required (max " + max + " characters)");
  return v;
}

export function createHazard(actor: User, input: Record<string, unknown>, id: string, now: Date): Hazard {
  if (actor.role !== "employee") throw new Error("Only an employee can report a hazard");
  return {
    id, siteId: actor.siteId, reporterId: actor.id, status: "open", createdAt: now.toISOString(),
    title: text(input.title, "Title", 120),
    location: text(input.location, "Location", 120),
    description: text(input.description, "Description", 1000),
  };
}

export function assignAction(actor: User, hazard: Hazard, input: Record<string, unknown>, today: string): Hazard {
  if (actor.role !== "officer") throw new Error("Only a safety officer can assign actions");
  if (actor.siteId !== hazard.siteId) throw new Error("Hazard belongs to another site");
  if (hazard.status !== "open") throw new Error("An action is already assigned");
  const assignee = users.find((u) => u.id === input.assigneeId);
  if (!assignee || assignee.role !== "supervisor" || assignee.siteId !== hazard.siteId) throw new Error("Invalid assignee");
  const dueDate = text(input.dueDate, "Due date", 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate) || dueDate < today) throw new Error("Due date cannot be in the past");
  return { ...hazard, status: "assigned", action: { task: text(input.task, "Task", 300), assigneeId: assignee.id, dueDate, assignedBy: actor.id } };
}

export function visibleHazards(actor: User, all: Hazard[]): Hazard[] {
  const site = all.filter((h) => h.siteId === actor.siteId);
  if (actor.role === "employee") return site.filter((h) => h.reporterId === actor.id);
  if (actor.role === "supervisor") return site.filter((h) => h.action?.assigneeId === actor.id);
  return site;
}
