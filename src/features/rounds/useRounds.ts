"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  castBallot,
  closeRound,
  createRound,
  deleteRound,
  fetchRoundDetail,
  fetchRounds,
  roundKey,
  ROUNDS_KEY,
} from "./roundsApi";
import { GAMES_KEY } from "@/features/games/gamesApi";
import { useIdentity } from "@/features/access/useAccess";
import type { BallotPayload, BallotRow, RoundDetail, RoundRow, VotingMethod } from "@/lib/database.types";

export function useRounds() {
  const { key } = useIdentity();
  const query = useQuery({ queryKey: ROUNDS_KEY, queryFn: () => fetchRounds(key), refetchInterval: 30_000 });
  const rounds = query.data ?? [];
  return {
    rounds,
    open: rounds.filter((r) => r.status === "open"),
    closed: rounds.filter((r) => r.status === "closed"),
    isLoading: query.isPending,
    isError: query.isError,
    refetch: query.refetch,
  };
}

export function useRoundDetail(roundId: string) {
  const id = useIdentity();
  return useQuery({
    queryKey: roundKey(roundId),
    queryFn: () => fetchRoundDetail(id, roundId),
    refetchInterval: 10_000,
  });
}

export function useCreateRound() {
  const id = useIdentity();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { title: string; method: VotingMethod; secret: boolean; gameIds: string[] }) =>
      createRound(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ROUNDS_KEY }),
  });
}

/** Optimistic: my ballot in the round detail cache updates at press time. */
export function useSaveBallot(roundId: string) {
  const id = useIdentity();
  const qc = useQueryClient();
  const key = roundKey(roundId);
  return useMutation({
    mutationFn: (payload: BallotPayload) => castBallot(id, roundId, payload),
    onMutate: async (payload) => {
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<RoundDetail>(key);
      if (prev) qc.setQueryData<RoundDetail>(key, applyBallot(prev, id.me, payload));
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(key, ctx.prev);
    },
  });
}

export function applyBallot(detail: RoundDetail, voter: string, payload: BallotPayload): RoundDetail {
  const now = new Date().toISOString();
  const existing = detail.ballots.find((b) => b.voter === voter);
  const ballot: BallotRow = existing
    ? { ...existing, payload, updated_at: now }
    : { round_id: detail.round.id, voter, payload, created_at: now, updated_at: now };
  const ballots = existing ? detail.ballots.map((b) => (b.voter === voter ? ballot : b)) : [...detail.ballots, ballot];
  const voters = detail.voters.some((v) => v.voter === voter)
    ? detail.voters.map((v) => (v.voter === voter ? { ...v, updated_at: now } : v))
    : [...detail.voters, { voter, updated_at: now }];
  return { ...detail, ballots, voters };
}

export function useCloseRound(roundId: string) {
  const { key } = useIdentity();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (winnerGameId: string) => closeRound(key, roundId, winnerGameId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: roundKey(roundId) });
      void qc.invalidateQueries({ queryKey: ROUNDS_KEY });
      void qc.invalidateQueries({ queryKey: GAMES_KEY });
    },
  });
}

export function useDeleteRound() {
  const id = useIdentity();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (roundId: string) => deleteRound(id, roundId),
    onMutate: async (roundId) => {
      await qc.cancelQueries({ queryKey: ROUNDS_KEY });
      const prev = qc.getQueryData<RoundRow[]>(ROUNDS_KEY);
      qc.setQueryData<RoundRow[]>(ROUNDS_KEY, (list) => (list ?? []).filter((r) => r.id !== roundId));
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(ROUNDS_KEY, ctx.prev);
    },
  });
}
