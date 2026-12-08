"use client";

import { RequireAuth } from "@/components/RequireAuth";
import { LoadState } from "@/components/LoadState";
import { RoundList } from "@/features/rounds/RoundList";
import { useRounds } from "@/features/rounds/useRounds";
import { useGames, useUnplayGame } from "@/features/games/useGames";
import { useProfiles } from "@/features/profile/useProfiles";
import { GameCard } from "@/features/games/GameCard";

export default function HistoryPage() {
  return (
    <RequireAuth>
      <div className="flex flex-col gap-10">
        <PastRounds />
        <PlayedGames />
      </div>
    </RequireAuth>
  );
}

function PastRounds() {
  const { closed, isLoading, isError, refetch } = useRounds();
  return (
    <section>
      <h2 className="mb-3 text-xl font-bold">Past rounds</h2>
      <LoadState isLoading={isLoading} isError={isError} onRetry={() => void refetch()}>
        <RoundList rounds={closed} emptyText="No rounds closed yet." />
      </LoadState>
    </section>
  );
}

function PlayedGames() {
  const { played, isLoading, isError, refetch } = useGames();
  const { nameOf } = useProfiles();
  const unplay = useUnplayGame();
  return (
    <section>
      <h2 className="mb-3 text-xl font-bold">
        Played <span className="text-muted">({played.length})</span>
      </h2>
      <LoadState
        isLoading={isLoading}
        isError={isError}
        onRetry={() => void refetch()}
        isEmpty={played.length === 0}
        emptyTitle="Nothing played yet"
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {played.map((g) => (
            <GameCard
              key={g.id}
              game={g}
              compact
              nominatorName={nameOf(g.nominated_by)}
              footer={
                <button className="btn-ghost mt-2 self-end px-2 py-1 text-xs" onClick={() => unplay.mutate(g.id)}>
                  Back to the pool
                </button>
              }
            />
          ))}
        </div>
      </LoadState>
    </section>
  );
}
