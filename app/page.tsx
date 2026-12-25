import { currentUser } from "@/lib/auth";
import { readHazards } from "@/lib/db";
import { users, visibleHazards } from "@/lib/domain";
import { assign, login, logout, report } from "./actions";
import { today } from "@/lib/today";

export default async function Home({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const user = await currentUser();
  const alert = error && <p className="error" role="alert">{error}</p>;

  if (!user) return (
    <main>
      <h1>SafeShift</h1>
      <p>Workplace hazard reporting (demo data only)</p>
      {alert}
      <form action={login} className="card">
        <label>Role<select name="userId" defaultValue="employee">{users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select></label>
        <label>Demo password<input type="password" name="password" required /></label>
        <button>Sign in</button>
      </form>
    </main>
  );

  const hazards = visibleHazards(user, await readHazards());
  const supervisors = users.filter((u) => u.role === "supervisor" && u.siteId === user.siteId);
  const minDate = today();

  return (
    <main>
      <header>
        <div><h1>SafeShift</h1><p>{user.name} · {user.siteId}</p></div>
        <form action={logout}><button>Sign out</button></form>
      </header>
      {alert}
      {user.role === "employee" && (
        <form action={report} className="card">
          <h2>Report a hazard</h2>
          <label>Title<input name="title" required maxLength={120} /></label>
          <label>Location<input name="location" required maxLength={120} /></label>
          <label>What did you observe?<textarea name="description" required maxLength={1000} rows={4} /></label>
          <button>Submit report</button>
        </form>
      )}
      <h2>Hazards ({hazards.length})</h2>
      {hazards.length === 0 && <p>No hazards to show.</p>}
      {hazards.map((h) => (
        <article key={h.id} className="card">
          <h3>{h.title} <span className={"badge " + h.status}>{h.status}</span></h3>
          <p>{h.location} · {h.createdAt.slice(0, 10)}</p>
          <p>{h.description}</p>
          {h.action && <p><strong>Corrective action:</strong> {h.action.task} · {users.find((u) => u.id === h.action?.assigneeId)?.name} · due {h.action.dueDate}</p>}
          {user.role === "officer" && h.status === "open" && (
            <form action={assign}>
              <input type="hidden" name="hazardId" value={h.id} />
              <label>Corrective task<input name="task" required maxLength={300} /></label>
              <label>Assign to<select name="assigneeId">{supervisors.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select></label>
              <label>Due date<input type="date" name="dueDate" min={minDate} required /></label>
              <button>Assign action</button>
            </form>
          )}
        </article>
      ))}
    </main>
  );
}
