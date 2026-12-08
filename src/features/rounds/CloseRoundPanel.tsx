"use client";

import { useState } from "react";
import { useCloseRound } from "./useRounds";
import type { GameRow } from "@/lib/database.types";

type CloseProps = {
  roundId: string;
  winners: string[];
  gameIds: string[];
  gamesById: Map<string, GameRow>;
  voterCount: number;
};

export function CloseRoundPanel({ roundId, winners, gameIds, gamesById, voterCount }: CloseProps) {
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
