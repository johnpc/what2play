"use client";

import { useProfiles } from "@/features/profile/useProfiles";

export function VoterList({ voters }: { voters: { user_id: string }[] }) {
  const { profiles, nameOf } = useProfiles();
  const voted = new Set(voters.map((v) => v.user_id));
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Who has voted">
      {profiles.map((p) => (
        <li
          key={p.id}
          className={`chip ${voted.has(p.id) ? "border-accent/50 text-accent" : ""}`}
          title={voted.has(p.id) ? "voted" : "not yet"}
        >
          {voted.has(p.id) ? "✓ " : "· "}
          {nameOf(p.id)}
        </li>
      ))}
    </ul>
  );
}
