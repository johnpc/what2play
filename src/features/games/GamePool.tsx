"use client";

import Link from "next/link";
import { useGames, useDeleteGame } from "./useGames";
import { useIdentity } from "@/features/access/useAccess";
import { GameCard } from "./GameCard";
import { LoadState } from "@/components/LoadState";

/** The unplayed nominations, newest first. */
export function GamePool() {
  const { pool, isLoading, isError, refetch } = useGames();
  const { me } = useIdentity();
  const remove = useDeleteGame();

  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-xl font-bold">
          The pool <span className="text-muted">({pool.length})</span>
        </h2>
        <Link href="/nominate" className="btn-primary">
          + Nominate
        </Link>
      </div>
      <LoadState
        isLoading={isLoading}
        isError={isError}
        onRetry={() => void refetch()}
        isEmpty={pool.length === 0}
        emptyTitle="No games in the pool"
        emptyHint="Nominate something that fits four or more of you."
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {pool.map((g) => (
            <GameCard
              key={g.id}
              game={g}
              nominatorName={g.nominated_by}
              footer={
                me === g.nominated_by ? (
                  <button className="btn-danger mt-2 self-end px-2 py-1 text-xs" onClick={() => remove.mutate(g.id)}>
                    Remove
                  </button>
                ) : undefined
              }
            />
          ))}
        </div>
      </LoadState>
    </section>
  );
}
