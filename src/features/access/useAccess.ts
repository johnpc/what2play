"use client";

import { useContext } from "react";
import { AccessContext, type AccessContextValue } from "./AccessProvider";

export function useAccess(): AccessContextValue {
  const ctx = useContext(AccessContext);
  if (!ctx) throw new Error("useAccess must be used inside <AccessProvider>");
  return ctx;
}

/** For hooks that run only behind <RequireAccess>: the key and name are guaranteed. */
export function useIdentity(): { key: string; me: string } {
  const { key, me } = useAccess();
  if (!key || !me) throw new Error("useIdentity needs an access key and a chosen name");
  return { key, me };
}
