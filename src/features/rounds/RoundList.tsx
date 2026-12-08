"use client";

import Link from "next/link";
import type { RoundRow } from "@/lib/database.types";
import { METHODS } from "./ballot";
import { useGames } from "@/features/games/useGames";
import { useProfiles } from "@/features/profile/useProfiles";

export function RoundList({ rounds, emptyText }: { rounds: RoundRow[]; emptyText: string }) {
  const { games } = useGames();
  const { nameOf } = useProfiles();
  const titleOf = (id: string | null): string => games.find((g) => g.id === id)?.title ?? "";
  if (rounds.length === 0) return <p className="text-muted">{emptyText}</p>;
  return (
    <ul className="flex flex-col gap-2">
      {rounds.map((r) => (
        <li key={r.id}>
          <Link
            href={`/rounds/${r.id}`}
            className="card flex items-center justify-between gap-3 p-4 hover:border-muted"
          >
            <div>
              <p className="font-semibold">{r.title}</p>
              <p className="text-xs text-muted">
                {METHODS.find((m) => m.id === r.method)?.name} · started by {nameOf(r.created_by)} ·{" "}
                {new Date(r.created_at).toLocaleDateString()}
              </p>
            </div>
            <div className="text-right text-sm">
              {r.status === "open" ? (
                <span className="chip border-accent/50 text-accent">voting open</span>
              ) : (
                <span className="text-muted">→ {titleOf(r.winner_game_id) || "no winner"}</span>
              )}
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
