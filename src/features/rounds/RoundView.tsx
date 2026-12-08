"use client";

import { useMemo, useState } from "react";
import { useRoundDetail, useCloseRound } from "./useRounds";
import { useBallot } from "./useBallot";
import { computeResults } from "./results";
import { METHODS } from "./ballot";
import { BallotEditor } from "./BallotEditor";
import { RoundResults } from "./RoundResults";
import { VoterList } from "./VoterList";
import { useGames } from "@/features/games/useGames";
import { useSession } from "@/features/auth/useSession";
import { LoadState } from "@/components/LoadState";
import type { RoundDetail } from "./roundsApi";
import type { GameRow } from "@/lib/database.types";

export function RoundView({ roundId }: { roundId: string }) {
  const detail = useRoundDetail(roundId);
  const { games, isLoading: gamesLoading } = useGames();
  const gamesById = useMemo(() => new Map(games.map((g) => [g.id, g])), [games]);
  return (
    <LoadState
      isLoading={detail.isPending || gamesLoading}
      isError={detail.isError}
      onRetry={() => void detail.refetch()}
    >
      {detail.data && <RoundBody detail={detail.data} gamesById={gamesById} />}
    </LoadState>
  );
}

function RoundBody({ detail, gamesById }: { detail: RoundDetail; gamesById: Map<string, GameRow> }) {
  const { user } = useSession();
  const { round } = detail;
  const method = METHODS.find((m) => m.id === round.method);
  const results = useMemo(
    () => computeResults(round.method, detail.gameIds, detail.ballots),
    [round.method, detail.gameIds, detail.ballots],
  );
  const showResults = round.status === "closed" || !round.secret;
  const winner = round.winner_game_id ? gamesById.get(round.winner_game_id) : undefined;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-muted">
            {method?.name} · {round.secret ? "secret ballot" : "open ballot"} · {round.status}
          </p>
          <h1 className="text-3xl font-bold">{round.title}</h1>
        </div>
        <VoterList voters={detail.voters} />
      </header>

      {winner && (
        <div className="card border-accent/50 bg-accent/10 p-5">
          <p className="text-sm text-accent">We&apos;re playing</p>
          <p className="text-2xl font-bold">{winner.title}</p>
        </div>
      )}

      {round.status === "open" && user && (
        <section className="card p-5">
          <h2 className="mb-3 text-lg font-semibold">Your ballot</h2>
          <BallotSection detail={detail} userId={user.id} gamesById={gamesById} />
        </section>
      )}

      {showResults && (
        <section className="card p-5">
          <h2 className="mb-3 text-lg font-semibold">{round.status === "closed" ? "Results" : "Live tally"}</h2>
          <RoundResults results={results} gamesById={gamesById} voterCount={detail.ballots.length} />
        </section>
      )}

      {round.status === "open" && (
        <CloseRound
          roundId={round.id}
          winners={results.winners}
          gameIds={detail.gameIds}
          gamesById={gamesById}
          voterCount={detail.voters.length}
        />
      )}
    </div>
  );
}

function BallotSection({
  detail,
  userId,
  gamesById,
}: {
  detail: RoundDetail;
  userId: string;
  gamesById: Map<string, GameRow>;
}) {
  const ballot = useBallot(detail, userId);
  return (
    <div className="flex flex-col gap-3">
      <BallotEditor ballot={ballot} gamesById={gamesById} gameIds={detail.gameIds} />
      <p className="text-xs text-muted">
        {ballot.error ? (
          <span className="text-danger">{ballot.error}</span>
        ) : ballot.saving ? (
          "Saving…"
        ) : ballot.cast ? (
          "Saved. Change it any time before the round closes."
        ) : (
          "Nothing cast yet."
        )}
      </p>
    </div>
  );
}

type CloseProps = {
  roundId: string;
  winners: string[];
  gameIds: string[];
  gamesById: Map<string, GameRow>;
  voterCount: number;
};

function CloseRound({ roundId, winners, gameIds, gamesById, voterCount }: CloseProps) {
  const close = useCloseRound(roundId);
  const [pick, setPick] = useState<string>("");
  const chosen = pick || winners[0] || "";
  const tie = winners.length > 1;
  return (
    <section className="card flex flex-col gap-3 p-5">
      <h2 className="text-lg font-semibold">Close the round</h2>
      <p className="text-sm text-muted">
        {voterCount} of you have voted. Closing locks ballots, reveals them, and marks the winner as played.
        {tie && <span className="text-warn"> It&apos;s a tie: pick the winner.</span>}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <select className="input max-w-xs" value={chosen} onChange={(e) => setPick(e.target.value)}>
          <option value="" disabled>
            Winner…
          </option>
          {gameIds.map((id) => (
            <option key={id} value={id}>
              {gamesById.get(id)?.title ?? "?"}
              {winners.includes(id) ? " (leading)" : ""}
            </option>
          ))}
        </select>
        <button className="btn-primary" disabled={!chosen || close.isPending} onClick={() => close.mutate(chosen)}>
          Close &amp; play
        </button>
      </div>
      {close.error && <p className="text-sm text-danger">{close.error.message}</p>}
    </section>
  );
}
