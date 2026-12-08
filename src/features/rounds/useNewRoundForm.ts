"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { VotingMethod } from "@/lib/database.types";
import { useCreateRound } from "./useRounds";
import { useGames } from "@/features/games/useGames";

export function defaultTitle(now: Date = new Date()): string {
  return `Game night ${now.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
}

export function useNewRoundForm() {
  const router = useRouter();
  const { pool, isLoading, isError, refetch } = useGames();
  const create = useCreateRound();
  const [title, setTitle] = useState(() => defaultTitle());
  const [method, setMethod] = useState<VotingMethod>("ranked");
  const [secret, setSecret] = useState(true);
  const [picked, setPicked] = useState<Set<string> | null>(null); // null = "every unplayed game"
  const selected = picked ?? new Set(pool.map((g) => g.id));

  const toggle = (id: string): void => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setPicked(next);
  };

  const canSubmit = title.trim().length > 0 && selected.size >= 2 && !create.isPending;

  const submit = async (): Promise<void> => {
    if (!canSubmit) return;
    const id = await create.mutateAsync({ title: title.trim(), method, secret, gameIds: [...selected] });
    router.push(`/rounds/${id}`);
  };

  return {
    pool,
    isLoading,
    isError,
    refetch,
    title,
    setTitle,
    method,
    setMethod,
    secret,
    setSecret,
    selected,
    toggle,
    canSubmit,
    submit,
    error: create.error?.message ?? null,
  };
}
