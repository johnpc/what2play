"use client";

import type { ReactNode } from "react";
import { useAccess } from "@/features/access/useAccess";
import { WhoAreYou } from "@/features/access/WhoAreYou";

/** Gate: needs the shared link's key (checked against the backend) and a chosen name. */
export function RequireAccess({ children }: { children: ReactNode }) {
  const { key, me, members, membersError, isCheckingKey } = useAccess();
  if (isCheckingKey) return <p className="text-muted">One sec…</p>;
  if (!key || membersError)
    return (
      <div className="mx-auto mt-10 max-w-md card p-6">
        <h1 className="text-2xl font-bold">You need the link</h1>
        <p className="mt-2 text-muted">
          {membersError
            ? "That link doesn't work any more. Ask John for the current one."
            : "This is a private thing for four people. Open the link John sent you and you're in."}
        </p>
      </div>
    );
  if (!me) return <WhoAreYou members={members} />;
  return <>{children}</>;
}
