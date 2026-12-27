import AgentPanel from "@/components/agent-panel";
import { PageHeader } from "@/components/ui";
import { readState } from "@/lib/db";
import { visibleHazards } from "@/lib/domain";
import { requireUser } from "@/lib/session";
import { today } from "@/lib/today";

export default async function Dashboard() {
  const user = await requireUser();
  const state = await readState();
  const day = today();
  const lead = user.role === "officer" || user.role === "supervisor";
  const all = lead || user.role === "admin";
  const hazards = visibleHazards(user, state.hazards);
  const permits = state.permits.filter((p) => p.siteId === user.siteId && (all || p.requesterId === user.id));
  const inspections = all ? state.inspections.filter((i) => i.siteId === user.siteId) : [];
  const training = state.training.filter((t) => t.siteId === user.siteId && (all || t.userId === user.id));
  const overdue = hazards.filter((h) => h.action && h.action.dueDate < day).length + inspections.filter((i) => i.status === "pending" && i.dueDate < day).length;
  const stats: [string, number][] = [
    ["Open hazards", hazards.filter((h) => h.status === "open").length],
    ["Overdue items", overdue],
    ["Pending permits", permits.filter((p) => p.status === "pending").length],
    ["Expired training", training.filter((t) => t.expiresOn < day).length],
  ];
  return (
    <>
      <PageHeader title="Dashboard" note={"Welcome, " + user.name + ". Here is today's safety overview."} />
      <section className="stats">{stats.map(([label, n]) => <div key={label} className="card"><strong>{n}</strong><span>{label}</span></div>)}</section>
      {lead && <><h2>Assistant</h2><AgentPanel name="brief" /></>}
    </>
  );
}
