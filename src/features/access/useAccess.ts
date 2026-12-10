"use client";

import { useContext } from "react";
import { AccessContext, type AccessContextValue } from "./AccessProvider";

export function useAccess(): AccessContextValue {
  const ctx = useContext(AccessContext);
  if (!ctx) throw new Error("useAccess must be used inside <AccessProvider>");
  return ctx;
}

/** For hooks that run only behind <RequireAccess>: the key ("" in open mode) and name are known. */
export function useIdentity(): { key: string; me: string } {
  const { key, me } = useAccess();
  if (key === null || !me) throw new Error("useIdentity needs the access state and a chosen name");
  return { key, me };
}
