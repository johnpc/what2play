"use client";

import { useState, type FormEvent } from "react";
import { useSession } from "./useSession";
import { describeAuthFailure } from "./authApi";

export function useSignInForm() {
  const { signIn } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, setPending] = useState(false);

  const submit = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    setPending(true);
    setError(null);
    const failure = await signIn(email.trim(), password);
    if (failure) setError(describeAuthFailure(failure));
    setPending(false);
  };

  return { email, setEmail, password, setPassword, error, isPending, submit };
}
