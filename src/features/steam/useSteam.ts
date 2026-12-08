"use client";

import { useQuery } from "@tanstack/react-query";
import type { SteamGameDetails, SteamSearchHit } from "@/lib/steam";
import { ACCESS_HEADER } from "@/lib/serverAuth";
import { useIdentity } from "@/features/access/useAccess";

async function getJson<T>(url: string, key: string): Promise<T> {
  const res = await fetch(url, { headers: { [ACCESS_HEADER]: key } });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error ?? `Request failed (${res.status})`);
  }
  return (await res.json()) as T;
}

export function useSteamSearch(term: string) {
  const { key } = useIdentity();
  const q = term.trim();
  return useQuery({
    queryKey: ["steam", "search", q],
    queryFn: () => getJson<{ hits: SteamSearchHit[] }>(`/api/steam/search?q=${encodeURIComponent(q)}`, key),
    enabled: q.length >= 2,
    staleTime: 10 * 60_000,
    select: (d) => d.hits,
  });
}

export function useSteamDetails(appid: number | null) {
  const { key } = useIdentity();
  return useQuery({
    queryKey: ["steam", "app", appid],
    queryFn: () => getJson<SteamGameDetails>(`/api/steam/app/${appid}`, key),
    enabled: appid !== null,
    staleTime: 60 * 60_000,
  });
}
