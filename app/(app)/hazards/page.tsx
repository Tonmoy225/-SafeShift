import AgentPanel from "@/components/agent-panel";
import { Badge, Empty, PageHeader, type PageProps } from "@/components/ui";
import { readState } from "@/lib/db";
import { users, visibleHazards } from "@/lib/domain";
import { nameOf } from "@/lib/safety";
import { requireUser } from "@/lib/session";
import { today } from "@/lib/today";
import { assign, report } from "./actions";

export default async function Hazards({ searchParams }: PageProps) {
  const { error } = await searchParams;
  const user = await requireUser();
  const hazards = visibleHazards(user, (await readState()).hazards);
  const supervisors = users.filter((u) => u.role === "supervisor" && u.siteId === user.siteId);
  return (
    <>
      <PageHeader title="Hazards" note="Report unsafe conditions and track corrective actions." error={error} />
      {user.role === "employee" && (
        <>
          <AgentPanel name="hazard-draft" />
          <h2>Report a hazard</h2>
          <form action={report} className="card grid">
            <label>Title<input name="title" required maxLength={120} /></label>
            <label>Location<input name="location" required maxLength={120} /></label>
            <label className="wide">What did you observe?<textarea name="description" required maxLength={1000} rows={4} /></label>
            <div><button>Submit report</button></div>
          </form>
        </>
      )}
      <h2>Reports ({hazards.length})</h2>
      {hazards.length === 0 && <Empty>No hazards to show.</Empty>}
      {hazards.map((h) => (
        <article key={h.id} className="card">
          <div className="split"><h3>{h.title}</h3><Badge tone={h.status === "open" ? "amber" : "green"}>{h.status}</Badge></div>
          <p className="meta">{h.location} · {h.createdAt.slice(0, 10)}</p>
          <p>{h.description}</p>
          {h.action && <p><strong>Corrective action:</strong> {h.action.task} · {nameOf(h.action.assigneeId)} · due {h.action.dueDate}</p>}
          {user.role === "officer" && h.status === "open" && (
            <form action={assign} className="grid">
              <input type="hidden" name="hazardId" value={h.id} />
              <label>Corrective task<input name="task" required maxLength={300} /></label>
              <label>Assign to<select name="assigneeId">{supervisors.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select></label>
              <label>Due date<input type="date" name="dueDate" min={today()} required /></label>
              <div className="wide"><button>Assign action</button></div>
            </form>
          )}
        </article>
      ))}
    </>
  );
}
