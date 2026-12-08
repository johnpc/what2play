"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchProfiles, PROFILES_KEY, renameProfile } from "./profileApi";
import type { ProfileRow } from "@/lib/database.types";

export function useProfiles() {
  const query = useQuery({ queryKey: PROFILES_KEY, queryFn: fetchProfiles, staleTime: 60_000 });
  const byId = new Map((query.data ?? []).map((p) => [p.id, p]));
  const nameOf = (id: string): string => byId.get(id)?.display_name ?? "someone";
  return {
    profiles: query.data ?? [],
    nameOf,
    isLoading: query.isPending,
    isError: query.isError,
    refetch: query.refetch,
  };
}

export function useRenameProfile(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (displayName: string) => renameProfile(id, displayName),
    onMutate: async (displayName) => {
      await qc.cancelQueries({ queryKey: PROFILES_KEY });
      const prev = qc.getQueryData<ProfileRow[]>(PROFILES_KEY);
      qc.setQueryData<ProfileRow[]>(PROFILES_KEY, (list) =>
        (list ?? []).map((p) => (p.id === id ? { ...p, display_name: displayName } : p)),
      );
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(PROFILES_KEY, ctx.prev);
    },
  });
}
