import { redirect } from "next/navigation";
import AgentPanel from "@/components/agent-panel";
import PrintButton from "@/components/print-button";
import { PageHeader } from "@/components/ui";
import { readState } from "@/lib/db";
import { visibleHazards } from "@/lib/domain";
import { nameOf } from "@/lib/safety";
import { requireUser } from "@/lib/session";
import { today } from "@/lib/today";
import "./report.css";

function Table({ head, rows }: { head: string[]; rows: string[][] }) {
  if (rows.length === 0) return <p className="meta">No records.</p>;
  return (
    <div className="table-wrap">
      <table>
        <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
function Flow({ steps }: { steps: [string, string][] }) {
  return <ol className="flow">{steps.map(([who, what]) => <li key={what}>{what}<small>{who}</small></li>)}</ol>;
}

export default async function Reports() {
  const user = await requireUser();
  if (user.role === "employee") redirect("/dashboard");
  const state = await readState();
  const day = today();
  const hazards = visibleHazards(user, state.hazards);
  const permits = state.permits.filter((p) => p.siteId === user.siteId);
  const inspections = state.inspections.filter((i) => i.siteId === user.siteId);
  const training = state.training.filter((t) => t.siteId === user.siteId);
  const overdue = hazards.filter((h) => h.action && h.action.dueDate < day).length + inspections.filter((i) => i.status === "pending" && i.dueDate < day).length;
  const summary = [
    ["Hazards (open / total)", hazards.filter((h) => h.status === "open").length + " / " + hazards.length],
    ["Overdue actions and inspections", String(overdue)],
    ["Permits pending", String(permits.filter((p) => p.status === "pending").length)],
    ["Training records expired", String(training.filter((t) => t.expiresOn < day).length)],
  ];

  return (
    <>
      <PageHeader title="Safety report" note={`Site ${user.siteId} · ${day} · prepared for ${user.name}`} />
      <PrintButton />

      <h2>1. Summary</h2>
      <Table head={["Measure", "Value"]} rows={summary} />

      <h2>2. Hazards and corrective actions</h2>
      <Table head={["Hazard", "Location", "Status", "Action", "Assigned to", "Due"]}
        rows={hazards.map((h) => [h.title, h.location, h.status, h.action?.task ?? "-", h.action ? nameOf(h.action.assigneeId) : "-", h.action?.dueDate ?? "-"])} />

      <h2>3. Work permits</h2>
      <Table head={["Type", "Details", "Requested by", "Status", "Decided by"]}
        rows={permits.map((p) => [p.type, p.details, nameOf(p.requesterId), p.status, p.approverId ? nameOf(p.approverId) : "-"])} />

      <h2>4. Inspections</h2>
      <Table head={["Item", "Due", "Status"]}
        rows={inspections.map((i) => [i.item, i.dueDate, i.status === "pending" && i.dueDate < day ? "overdue" : i.status])} />

      <h2>5. Training</h2>
      <Table head={["Person", "Course", "Expires", "Status"]}
        rows={training.map((t) => [nameOf(t.userId), t.course, t.expiresOn, t.expiresOn < day ? "expired" : "valid"])} />

      {user.role !== "admin" && (
        <>
          <h2>6. Follow-up brief</h2>
          <p className="meta no-print">Generate the brief before printing to include it in the PDF.</p>
          <AgentPanel name="brief" />
        </>
      )}

      <h2>How to use</h2>
      <ol className="card">
        <li>Employee: open Hazards, draft with the assistant, check the text, then submit.</li>
        <li>Safety Officer: assign a corrective action with a due date.</li>
        <li>Officer or Supervisor: decide permits requested by someone else.</li>
        <li>Open Reports, generate the brief, then choose Download PDF / Print.</li>
      </ol>

      <h2>Work diagram</h2>
      <p>Hazard flow</p>
      <Flow steps={[["Employee", "Observe"], ["AI, optional", "Draft"], ["Employee", "Submit"], ["Safety Officer", "Assign action"], ["Officer / Supervisor", "Follow up"]]} />
      <p>AI flow</p>
      <Flow steps={[["Server", "Check role and site"], ["Server", "Read allowed facts"], ["Server", "Check quota"], ["AI", "Write draft"], ["Server", "Verify evidence or fallback"], ["User", "Review"]]} />
    </>
  );
}
