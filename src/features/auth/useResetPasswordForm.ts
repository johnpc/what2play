"use client";

import { useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { describeAuthFailure, requestPasswordReset, resetPassword } from "./authApi";
import { SESSION_KEY } from "./SessionProvider";

export function useResetPasswordForm() {
  const token = useSearchParams().get("token");
  const phase: "request" | "set" = token ? "set" : "request";
  const router = useRouter();
  const qc = useQueryClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [isPending, setPending] = useState(false);

  const submit = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    setPending(true);
    setError(null);
    if (phase === "request") {
      const failure = await requestPasswordReset(email.trim(), `${window.location.origin}/reset`);
      if (failure) setError(describeAuthFailure(failure));
      else setDone("If that address has a seat, a link is on its way. Check spam too.");
    } else {
      const failure = await resetPassword(token ?? "", password);
      if (failure) setError(describeAuthFailure(failure));
      else {
        // The backend ends every session on reset; send them to sign in with the new password.
        await qc.invalidateQueries({ queryKey: SESSION_KEY });
        setDone("Password saved. Sign in with it now.");
        setTimeout(() => router.push("/"), 1200);
      }
    }
    setPending(false);
  };

  return { phase, email, setEmail, password, setPassword, error, done, isPending, submit };
}
