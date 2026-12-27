import type { ReactNode } from "react";

export function PageHeader({ title, note, error }: { title: string; note: string; error?: string }) {
  return (
    <>
      <header className="page-head"><h1>{title}</h1><p>{note}</p></header>
      {error && <p className="error" role="alert">{error}</p>}
    </>
  );
}
export function Badge({ tone, children }: { tone: "amber" | "green" | "red" | "gray"; children: ReactNode }) {
  return <span className={"badge " + tone}>{children}</span>;
}
export function Empty({ children }: { children: ReactNode }) {
  return <div className="card empty">{children}</div>;
}
export type PageProps = { searchParams: Promise<{ error?: string }> };
