"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  closeRound,
  createRound,
  deleteRound,
  fetchRoundDetail,
  fetchRounds,
  roundKey,
  ROUNDS_KEY,
  saveBallot,
  type RoundDetail,
} from "./roundsApi";
import { GAMES_KEY } from "@/features/games/gamesApi";
import type { BallotPayload, BallotRow, RoundRow } from "@/lib/database.types";

export function useRounds() {
  const query = useQuery({ queryKey: ROUNDS_KEY, queryFn: fetchRounds, refetchInterval: 30_000 });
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

export function useRoundDetail(id: string) {
  return useQuery({ queryKey: roundKey(id), queryFn: () => fetchRoundDetail(id), refetchInterval: 10_000 });
}

export function useCreateRound() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createRound,
    onSuccess: () => qc.invalidateQueries({ queryKey: ROUNDS_KEY }),
  });
}

/** Optimistic: the caller's ballot in the round detail cache updates at press time. */
export function useSaveBallot(roundId: string, userId: string) {
  const qc = useQueryClient();
  const key = roundKey(roundId);
  return useMutation({
    mutationFn: (payload: BallotPayload) => saveBallot(roundId, payload),
    onMutate: async (payload) => {
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<RoundDetail>(key);
      if (prev) qc.setQueryData<RoundDetail>(key, applyBallot(prev, userId, payload));
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(key, ctx.prev);
    },
  });
}

export function applyBallot(detail: RoundDetail, userId: string, payload: BallotPayload): RoundDetail {
  const now = new Date().toISOString();
  const existing = detail.ballots.find((b) => b.user_id === userId);
  const ballot: BallotRow = existing
    ? { ...existing, payload, updated_at: now }
    : { round_id: detail.round.id, user_id: userId, payload, created_at: now, updated_at: now };
  const ballots = existing
    ? detail.ballots.map((b) => (b.user_id === userId ? ballot : b))
    : [...detail.ballots, ballot];
  const voters = detail.voters.some((v) => v.user_id === userId)
    ? detail.voters.map((v) => (v.user_id === userId ? { ...v, updated_at: now } : v))
    : [...detail.voters, { user_id: userId, updated_at: now }];
  return { ...detail, ballots, voters };
}

export function useCloseRound(roundId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (winnerGameId: string) => closeRound(roundId, winnerGameId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: roundKey(roundId) });
      void qc.invalidateQueries({ queryKey: ROUNDS_KEY });
      void qc.invalidateQueries({ queryKey: GAMES_KEY });
    },
  });
}

export function useDeleteRound() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteRound,
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: ROUNDS_KEY });
      const prev = qc.getQueryData<RoundRow[]>(ROUNDS_KEY);
      qc.setQueryData<RoundRow[]>(ROUNDS_KEY, (list) => (list ?? []).filter((r) => r.id !== id));
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(ROUNDS_KEY, ctx.prev);
    },
  });
}
