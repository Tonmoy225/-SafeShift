import { Badge, Empty, PageHeader, type PageProps } from "@/components/ui";
import { readState } from "@/lib/db";
import { users } from "@/lib/domain";
import { nameOf } from "@/lib/safety";
import { requireUser } from "@/lib/session";
import { today } from "@/lib/today";
import { newTraining } from "./actions";

export default async function Training({ searchParams }: PageProps) {
  const { error } = await searchParams;
  const user = await requireUser();
  const day = today();
  const all = user.role !== "employee";
  const list = (await readState()).training.filter((t) => t.siteId === user.siteId && (all || t.userId === user.id));
  return (
    <>
      <PageHeader title="Training records" note="Who completed which safety course, and when it expires." error={error} />
      {(user.role === "admin" || user.role === "officer") && (
        <form action={newTraining} className="card grid">
          <label>Person<select name="userId">{users.filter((u) => u.siteId === user.siteId).map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select></label>
          <label>Course<input name="course" required maxLength={100} /></label>
          <label>Expires on<input type="date" name="expiresOn" required /></label>
          <div className="wide"><button>Add record</button></div>
        </form>
      )}
      <h2>Records ({list.length})</h2>
      {list.length === 0 ? <Empty>No training records yet.</Empty> : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Person</th><th>Course</th><th>Expires</th><th>Status</th></tr></thead>
            <tbody>{list.map((t) => (
              <tr key={t.id}><td>{nameOf(t.userId)}</td><td>{t.course}</td><td>{t.expiresOn}</td><td><Badge tone={t.expiresOn < day ? "red" : "green"}>{t.expiresOn < day ? "expired" : "valid"}</Badge></td></tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </>
  );
}
