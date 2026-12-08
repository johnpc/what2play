"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "@/features/auth/useSession";

const links = [
  { href: "/", label: "Now" },
  { href: "/nominate", label: "Nominate" },
  { href: "/history", label: "History" },
] as const;

export function Nav() {
  const { user } = useSession();
  const path = usePathname();
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-ink/80 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-4">
        <Link href="/" className="font-mono text-lg font-bold tracking-tight">
          <span className="text-accent">what</span>2<span className="text-accent-2">play</span>
        </Link>
        {user && (
          <nav className="flex items-center gap-1 text-sm">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={`rounded-lg px-3 py-1.5 ${path === l.href ? "bg-panel-2 text-fg" : "text-muted hover:text-fg"}`}
              >
                {l.label}
              </Link>
            ))}
            <Link href="/account" className="ml-2 rounded-lg px-3 py-1.5 text-muted hover:text-fg" aria-label="Account">
              {user.name || user.email || "Account"}
            </Link>
          </nav>
        )}
      </div>
    </header>
  );
}
