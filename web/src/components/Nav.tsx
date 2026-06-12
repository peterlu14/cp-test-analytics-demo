"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Overview" },
  { href: "/trend", label: "Trend" },
  { href: "/wafer", label: "Wafer Map" },
];

export default function Nav() {
  const pathname = usePathname();
  return (
    <nav className="flex items-center gap-1 border-b border-[var(--border)] px-6 py-3">
      <span className="mr-6 font-semibold tracking-tight">
        CP Test Analytics
        <span className="ml-2 rounded bg-[var(--surface-2)] px-1.5 py-0.5 text-[10px] font-normal text-[var(--muted)]">
          DEMO
        </span>
      </span>
      {LINKS.map((l) => {
        const active = pathname === l.href;
        return (
          <Link
            key={l.href}
            href={l.href}
            className={`rounded px-3 py-1.5 text-sm transition-colors ${
              active
                ? "bg-[var(--surface-2)] text-[var(--text)]"
                : "text-[var(--muted)] hover:text-[var(--text)]"
            }`}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
