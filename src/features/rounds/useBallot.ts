"use client";

import { useMemo, useState } from "react";
import type { BallotPayload, VotingMethod } from "@/lib/database.types";
import { emptyBallot, isCast, rankingOf } from "./ballot";
import { useSaveBallot } from "./useRounds";
import type { RoundDetail } from "./roundsApi";

/**
 * Local ballot draft that saves to the backend (optimistically) on every change.
 * Ranked ballots start as the round's game order so there is always a full ranking.
 */
export function useBallot(detail: RoundDetail, userId: string) {
  const method: VotingMethod = detail.round.method;
  const mine = detail.ballots.find((b) => b.user_id === userId)?.payload;
  const save = useSaveBallot(detail.round.id, userId);

  const initial = useMemo<BallotPayload>(() => {
    if (mine) return mine;
    if (method === "ranked") return { ranking: [] };
    return emptyBallot(method);
  }, [mine, method]);

  const [draft, setDraft] = useState<BallotPayload>(initial);
  const [seededFrom, setSeededFrom] = useState(initial);
  if (seededFrom !== initial) {
    // A fresh server copy arrived (or another tab changed it): adopt it.
    setSeededFrom(initial);
    setDraft(initial);
  }

  const update = (next: BallotPayload): void => {
    setDraft(next);
    save.mutate(next);
  };

  // For ranked rounds, games not yet ranked are listed below the ranking as "unranked".
  const ranking = rankingOf(draft);
  const unranked = detail.gameIds.filter((id) => !ranking.includes(id));

  return {
    method,
    draft,
    update,
    ranking,
    unranked,
    cast: isCast(method, draft),
    saving: save.isPending,
    error: save.error?.message ?? null,
  };
}
