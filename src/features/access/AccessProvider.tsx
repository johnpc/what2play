"use client";

import { createContext, useCallback, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { accessStore } from "./accessStore";
import { fetchMembers } from "./accessApi";
import type { MemberRow } from "@/lib/database.types";

export type AccessContextValue = {
  /** null until the browser has been read; "" when there is no key on this device. */
  key: string | null;
  me: string | null;
  members: MemberRow[];
  membersError: string | null;
  isCheckingKey: boolean;
  setMe: (name: string) => void;
  forget: () => void;
};

export const AccessContext = createContext<AccessContextValue | null>(null);

export function AccessProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const { key, me } = useSyncExternalStore(
    accessStore.subscribe,
    accessStore.getSnapshot,
    accessStore.getServerSnapshot,
  );

  // The member list doubles as the key check: in open mode any key works, otherwise a bad one fails here.
  const members = useQuery({
    queryKey: ["members", key],
    queryFn: () => fetchMembers(key ?? ""),
    enabled: key !== null,
    staleTime: Infinity,
    retry: false,
  });

  const setMe = useCallback((name: string) => accessStore.setMe(name), []);
  const forget = useCallback(() => {
    accessStore.forget();
    qc.clear();
  }, [qc]);

  const value = useMemo<AccessContextValue>(
    () => ({
      key,
      me,
      members: members.data ?? [],
      membersError: members.error?.message ?? null,
      isCheckingKey: key === null || members.isPending,
      setMe,
      forget,
    }),
    [key, me, members.data, members.error, members.isPending, setMe, forget],
  );

  return <AccessContext.Provider value={value}>{children}</AccessContext.Provider>;
}
