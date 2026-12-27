import { redirect } from "next/navigation";
import { Badge, Empty, PageHeader, type PageProps } from "@/components/ui";
import { readState } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { today } from "@/lib/today";
import { finishInspection, newInspection } from "./actions";

export default async function Inspections({ searchParams }: PageProps) {
  const { error } = await searchParams;
  const user = await requireUser();
  if (user.role === "employee") redirect("/dashboard");
  const day = today();
  const list = (await readState()).inspections.filter((i) => i.siteId === user.siteId);
  return (
    <>
      <PageHeader title="Inspections" note="Schedule checklist items and follow their due dates." error={error} />
      {user.role === "officer" && (
        <form action={newInspection} className="card grid">
          <label>Checklist item<input name="item" required maxLength={200} /></label>
          <label>Due date<input type="date" name="dueDate" required /></label>
          <div className="wide"><button>Schedule inspection</button></div>
        </form>
      )}
      <h2>Checklist ({list.length})</h2>
      {list.length === 0 && <Empty>No inspections scheduled.</Empty>}
      {list.map((i) => {
        const late = i.status === "pending" && i.dueDate < day;
        return (
          <article key={i.id} className="card split">
            <div><h3>{i.item}</h3><span className="meta">Due {i.dueDate}</span></div>
            <div className="split">
              <Badge tone={late ? "red" : i.status === "done" ? "green" : "amber"}>{late ? "overdue" : i.status}</Badge>
              {user.role !== "admin" && i.status === "pending" && <form action={finishInspection}><input type="hidden" name="id" value={i.id} /><button>Mark done</button></form>}
            </div>
          </article>
        );
      })}
    </>
  );
}
