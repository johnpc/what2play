"use client";

import { useAccess } from "@/features/access/useAccess";

export function VoterList({ voters }: { voters: { voter: string }[] }) {
  const { members } = useAccess();
  const voted = new Set(voters.map((v) => v.voter));
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Who has voted">
      {members.map((m) => (
        <li
          key={m.name}
          className={`chip ${voted.has(m.name) ? "border-accent/50 text-accent" : ""}`}
          title={voted.has(m.name) ? "voted" : "not yet"}
        >
          {voted.has(m.name) ? "✓ " : "· "}
          {m.name}
        </li>
      ))}
    </ul>
  );
}
