"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { deleteGame, fetchGames, GAMES_KEY, insertGame, unplayGame, updateGame } from "./gamesApi";
import type { GameInsert, GameRow, GameUpdate } from "@/lib/database.types";

export function useGames() {
  const query = useQuery({ queryKey: GAMES_KEY, queryFn: fetchGames, refetchInterval: 30_000 });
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
  const qc = useQueryClient();
  return useMutation({
    mutationFn: insertGame,
    onSuccess: (row) => qc.setQueryData<GameRow[]>(GAMES_KEY, (list) => [row, ...(list ?? [])]),
  });
}

export function useUpdateGame() {
  return useGamesMutation<{ id: string; patch: GameUpdate }>(
    ({ id, patch }) => updateGame(id, patch),
    (list, { id, patch }) => list.map((g) => (g.id === id ? { ...g, ...patch } : g)),
  );
}

export function useDeleteGame() {
  return useGamesMutation<string>(deleteGame, (list, id) => list.filter((g) => g.id !== id));
}

export function useUnplayGame() {
  return useGamesMutation<string>(unplayGame, (list, id) =>
    list.map((g) => (g.id === id ? { ...g, played_at: null } : g)),
  );
}

export type { GameInsert };
