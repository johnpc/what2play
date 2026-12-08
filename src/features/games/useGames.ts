"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { deleteGame, fetchGames, GAMES_KEY, nominateGame, unplayGame } from "./gamesApi";
import { useIdentity } from "@/features/access/useAccess";
import type { GameInput, GameRow } from "@/lib/database.types";

export function useGames() {
  const { key } = useIdentity();
  const query = useQuery({ queryKey: GAMES_KEY, queryFn: () => fetchGames(key), refetchInterval: 30_000 });
  const games = query.data ?? [];
  return {
    games,
    pool: games.filter((g) => g.played_at === null),
    played: games.filter((g) => g.played_at !== null),
    isLoading: query.isPending,
    isError: query.isError,
    refetch: query.refetch,
  };
}

/** Optimistic list edit: apply at press time, roll back on error, no refetch on success. */
function useGamesMutation<V>(mutationFn: (v: V) => Promise<unknown>, apply: (list: GameRow[], v: V) => GameRow[]) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn,
    onMutate: async (v: V) => {
      await qc.cancelQueries({ queryKey: GAMES_KEY });
      const prev = qc.getQueryData<GameRow[]>(GAMES_KEY);
      qc.setQueryData<GameRow[]>(GAMES_KEY, (list) => apply(list ?? [], v));
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(GAMES_KEY, ctx.prev);
    },
  });
}

export function useNominateGame() {
  const id = useIdentity();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (game: GameInput) => nominateGame(id, game),
    onSuccess: (row) => qc.setQueryData<GameRow[]>(GAMES_KEY, (list) => [row, ...(list ?? [])]),
  });
}

export function useDeleteGame() {
  const id = useIdentity();
  return useGamesMutation<string>(
    (gameId) => deleteGame(id, gameId),
    (list, gameId) => list.filter((g) => g.id !== gameId),
  );
}

export function useUnplayGame() {
  const { key } = useIdentity();
  return useGamesMutation<string>(
    (gameId) => unplayGame(key, gameId),
    (list, gameId) => list.map((g) => (g.id === gameId ? { ...g, played_at: null } : g)),
  );
}
