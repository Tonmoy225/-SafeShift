"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Nav({ links }: { links: [string, string][] }) {
  const path = usePathname();
  return (
    <nav>
      {links.map(([href, label]) => <Link key={href} href={href} className={path === href ? "active" : ""} aria-current={path === href ? "page" : undefined}>{label}</Link>)}
    </nav>
  );
}
