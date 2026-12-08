"use client";

import Link from "next/link";
import { RequireAccess } from "@/components/RequireAccess";
import { GamePool } from "@/features/games/GamePool";
import { RoundList } from "@/features/rounds/RoundList";
import { useRounds } from "@/features/rounds/useRounds";
import { LoadState } from "@/components/LoadState";

export default function HomePage() {
  return (
    <RequireAccess>
      <div className="flex flex-col gap-10">
        <OpenRounds />
        <GamePool />
      </div>
    </RequireAccess>
  );
}

function OpenRounds() {
  const { open, isLoading, isError, refetch } = useRounds();
  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-xl font-bold">Voting now</h2>
        <Link href="/rounds/new" className="btn-ghost">
          Start a round
        </Link>
      </div>
      <LoadState isLoading={isLoading} isError={isError} onRetry={() => void refetch()}>
        <RoundList rounds={open} emptyText="No vote running. Start a round when the pool has a couple of games." />
      </LoadState>
    </section>
  );
}
