"use client";

import { useQuery } from "@tanstack/react-query";
import type { SteamGameDetails, SteamSearchHit } from "@/lib/steam";

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { credentials: "same-origin" });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error ?? `Request failed (${res.status})`);
  }
  return (await res.json()) as T;
}

export function useSteamSearch(term: string) {
  const q = term.trim();
  return useQuery({
    queryKey: ["steam", "search", q],
    queryFn: () => getJson<{ hits: SteamSearchHit[] }>(`/api/steam/search?q=${encodeURIComponent(q)}`),
    enabled: q.length >= 2,
    staleTime: 10 * 60_000,
    select: (d) => d.hits,
  });
}

export function useSteamDetails(appid: number | null) {
  return useQuery({
    queryKey: ["steam", "app", appid],
    queryFn: () => getJson<SteamGameDetails>(`/api/steam/app/${appid}`),
    enabled: appid !== null,
    staleTime: 60 * 60_000,
  });
}
