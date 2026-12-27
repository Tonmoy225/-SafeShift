import { Badge, Empty, PageHeader, type PageProps } from "@/components/ui";
import { readState } from "@/lib/db";
import { nameOf, permitTypes } from "@/lib/safety";
import { requireUser } from "@/lib/session";
import { decide, newPermit } from "./actions";

const tone = { pending: "amber", approved: "green", rejected: "red" } as const;

export default async function Permits({ searchParams }: PageProps) {
  const { error } = await searchParams;
  const user = await requireUser();
  const lead = user.role === "officer" || user.role === "supervisor";
  const permits = (await readState()).permits.filter((p) => p.siteId === user.siteId && (lead || user.role === "admin" || p.requesterId === user.id));
  return (
    <>
      <PageHeader title="Work permits" note="Request permission for risky work. Nobody can approve their own request." error={error} />
      {user.role !== "admin" && (
        <form action={newPermit} className="card grid">
          <label>Permit type<select name="type">{permitTypes.map((t) => <option key={t}>{t}</option>)}</select></label>
          <label>Details<input name="details" required maxLength={500} /></label>
          <div className="wide"><button>Request permit</button></div>
        </form>
      )}
      <h2>Requests ({permits.length})</h2>
      {permits.length === 0 && <Empty>No permit requests yet.</Empty>}
      {permits.map((p) => (
        <article key={p.id} className="card">
          <div className="split"><h3>{p.type}</h3><Badge tone={tone[p.status]}>{p.status}</Badge></div>
          <p>{p.details}</p>
          <p className="meta">Requested by {nameOf(p.requesterId)}{p.approverId && " · decided by " + nameOf(p.approverId)}</p>
          {lead && p.status === "pending" && (
            <form action={decide} className="row">
              <input type="hidden" name="id" value={p.id} />
              <button name="decision" value="approved">Approve</button>
              <button name="decision" value="rejected" className="danger">Reject</button>
            </form>
          )}
        </article>
      ))}
    </>
  );
}
