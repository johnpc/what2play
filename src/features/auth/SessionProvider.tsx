"use client";

import { createContext, useCallback, useMemo, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchSessionUser, signIn, signOut, type AuthFailure, type SessionUser } from "./authApi";
import { ensureProfile } from "@/features/profile/profileApi";

export type SessionContextValue = {
  user: SessionUser | null;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<AuthFailure | null>;
  signOut: () => Promise<void>;
};

export const SessionContext = createContext<SessionContextValue | null>(null);

export const SESSION_KEY = ["session"] as const;

export function SessionProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: SESSION_KEY,
    queryFn: async () => {
      const user = await fetchSessionUser();
      if (user) await ensureProfile(user);
      return user;
    },
    staleTime: 5 * 60_000,
    retry: false,
  });

  const doSignIn = useCallback(
    async (email: string, password: string) => {
      const failure = await signIn(email, password);
      if (!failure) await qc.invalidateQueries({ queryKey: SESSION_KEY });
      return failure;
    },
    [qc],
  );

  const doSignOut = useCallback(async () => {
    await signOut();
    qc.clear();
  }, [qc]);

  const value = useMemo<SessionContextValue>(
    () => ({ user: query.data ?? null, isLoading: query.isPending, signIn: doSignIn, signOut: doSignOut }),
    [query.data, query.isPending, doSignIn, doSignOut],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}
