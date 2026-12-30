import type { ReactNode } from "react";
import { logout } from "@/app/login/actions";
import Nav from "@/components/nav";
import { requireUser } from "@/lib/session";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const links: [string, string][] = [["/dashboard", "Dashboard"], ["/hazards", "Hazards"], ["/permits", "Work permits"]];
  if (user.role !== "employee") links.push(["/inspections", "Inspections"]);
  links.push(["/training", "Training"]);
  if (user.role !== "employee") links.push(["/reports", "Reports"]);
  return (
    <div className="shell">
      <aside>
        <div className="logo">SafeShift</div>
        <Nav links={links} />
        <div className="who">
          {user.name}<small>{user.role} · {user.siteId}</small>
          <form action={logout}><button className="ghost">Sign out</button></form>
        </div>
      </aside>
      <main>{children}</main>
    </div>
  );
}
