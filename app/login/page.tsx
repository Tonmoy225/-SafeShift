import { redirect } from "next/navigation";
import type { PageProps } from "@/components/ui";
import { currentUser } from "@/lib/auth";
import { users } from "@/lib/domain";
import { login } from "./actions";

export default async function Login({ searchParams }: PageProps) {
  if (await currentUser()) redirect("/dashboard");
  const { error } = await searchParams;
  return (
    <div className="login">
      <form action={login} className="card">
        <h1>SafeShift</h1>
        <p className="meta">Workplace safety management · demo data only</p>
        {error && <p className="error" role="alert">{error}</p>}
        <label>Sign in as<select name="userId" defaultValue="employee">{users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select></label>
        <label>Password<input type="password" name="password" required /></label>
        <button>Sign in</button>
      </form>
    </div>
  );
}
