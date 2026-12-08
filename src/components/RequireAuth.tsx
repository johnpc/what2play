"use client";

import type { ReactNode } from "react";
import { useSession } from "@/features/auth/useSession";
import { SignInForm } from "@/features/auth/SignInForm";

/** Renders the sign-in form instead of the children while nobody is signed in. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, isLoading } = useSession();
  if (isLoading) return <p className="text-muted">Checking sign-in…</p>;
  if (!user) return <SignInForm />;
  return <>{children}</>;
}
