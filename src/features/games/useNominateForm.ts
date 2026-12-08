"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { SteamGameDetails } from "@/lib/steam";
import type { GameInsert } from "@/lib/database.types";
import { useNominateGame } from "./useGames";
import { useSession } from "@/features/auth/useSession";

export const MIN_PLAYERS = 4;

export type NominateDraft = {
  title: string;
  shortDescription: string;
  maxPlayers: number;
  coop: boolean;
  onlineCoop: boolean;
  note: string;
};

export function draftFromSteam(d: SteamGameDetails | null): NominateDraft {
  return {
    title: d?.title ?? "",
    shortDescription: d?.shortDescription ?? "",
    maxPlayers: MIN_PLAYERS,
    coop: d?.coop ?? false,
    onlineCoop: d?.onlineCoop ?? false,
    note: "",
  };
}

export function toInsert(draft: NominateDraft, steam: SteamGameDetails | null, userId: string): GameInsert {
  return {
    steam_appid: steam?.appid ?? null,
    title: draft.title.trim(),
    short_description: draft.shortDescription.trim().slice(0, 2000),
    header_image: steam?.headerImage ?? null,
    store_url: steam?.storeUrl ?? null,
    price_cents: steam?.priceCents ?? null,
    price_currency: steam?.currency ?? null,
    is_free: steam?.isFree ?? false,
    discount_pct: steam?.discountPct ?? 0,
    categories: steam?.categories ?? [],
    genres: steam?.genres ?? [],
    coop: draft.coop,
    online_coop: draft.onlineCoop,
    max_players: draft.maxPlayers,
    note: draft.note.trim().slice(0, 500),
    nominated_by: userId,
  };
}

export function validateDraft(draft: NominateDraft): string | null {
  if (draft.title.trim().length === 0) return "Give it a title.";
  if (!Number.isInteger(draft.maxPlayers) || draft.maxPlayers < MIN_PLAYERS)
    return `House rule: it has to support at least ${MIN_PLAYERS} players.`;
  return null;
}

export function useNominateForm(steam: SteamGameDetails | null) {
  const { user } = useSession();
  const router = useRouter();
  const nominate = useNominateGame();
  const [draft, setDraft] = useState<NominateDraft>(() => draftFromSteam(steam));
  const [error, setError] = useState<string | null>(null);

  // Re-seed when a different Steam game is picked (state derived from a prop, set during render).
  const [seededFrom, setSeededFrom] = useState(steam);
  if (seededFrom !== steam) {
    setSeededFrom(steam);
    setDraft(draftFromSteam(steam));
  }

  const patch = (p: Partial<NominateDraft>): void => setDraft((d) => ({ ...d, ...p }));

  const submit = async (): Promise<void> => {
    const problem = validateDraft(draft);
    if (problem) return setError(problem);
    if (!user) return setError("Sign in first.");
    setError(null);
    await nominate.mutateAsync(toInsert(draft, steam, user.id));
    router.push("/");
  };

  return { draft, patch, error: error ?? nominate.error?.message ?? null, submit, isPending: nominate.isPending };
}
