"use client";

import { useMemo, useState } from "react";
import type { BallotPayload, RoundDetail, VotingMethod } from "@/lib/database.types";
import { emptyBallot, isCast, rankingOf } from "./ballot";
import { useSaveBallot } from "./useRounds";
import { useIdentity } from "@/features/access/useAccess";

/** Local ballot draft that saves to the backend (optimistically) on every change. */
export function useBallot(detail: RoundDetail) {
  const { me } = useIdentity();
  const method: VotingMethod = detail.round.method;
  const mine = detail.ballots.find((b) => b.voter === me)?.payload;
  const save = useSaveBallot(detail.round.id);

  const initial = useMemo<BallotPayload>(() => mine ?? emptyBallot(method), [mine, method]);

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

  const ranking = rankingOf(draft);
  const unranked = detail.game_ids.filter((id) => !ranking.includes(id));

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
