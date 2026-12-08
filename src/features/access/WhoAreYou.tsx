"use client";

import type { MemberRow } from "@/lib/database.types";
import { useAccess } from "./useAccess";

export function WhoAreYou({ members }: { members: MemberRow[] }) {
  const { setMe } = useAccess();
  return (
    <div className="mx-auto mt-10 max-w-md card p-6">
      <h1 className="text-2xl font-bold">Who are you?</h1>
      <p className="mt-1 text-sm text-muted">Remembered on this device. Honour system.</p>
      <div className="mt-5 grid grid-cols-2 gap-3">
        {members.map((m) => (
          <button key={m.name} className="btn-ghost py-4 text-lg" onClick={() => setMe(m.name)}>
            {m.name}
          </button>
        ))}
      </div>
    </div>
  );
}
