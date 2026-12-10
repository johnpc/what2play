"use client";

import type { ReactNode } from "react";
import { useAccess } from "@/features/access/useAccess";
import { WhoAreYou } from "@/features/access/WhoAreYou";

/** Gate: a chosen name, plus the link's key when the backend is in locked mode. */
export function RequireAccess({ children }: { children: ReactNode }) {
  const { me, members, membersError, isCheckingKey } = useAccess();
  if (isCheckingKey) return <p className="text-muted">One sec…</p>;
  if (membersError)
    return (
      <div className="mx-auto mt-10 max-w-md card p-6">
        <h1 className="text-2xl font-bold">You need the link</h1>
        <p className="mt-2 text-muted">
          This is a private thing for four people. Open the link John sent you and you&apos;re in.
        </p>
      </div>
    );
  if (!me) return <WhoAreYou members={members} />;
  return <>{children}</>;
}
