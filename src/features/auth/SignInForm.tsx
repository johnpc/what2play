"use client";

import Link from "next/link";
import { useSignInForm } from "./useSignInForm";

export function SignInForm() {
  const f = useSignInForm();
  return (
    <div className="mx-auto mt-10 max-w-sm">
      <div className="card p-6">
        <h1 className="text-2xl font-bold">Sign in</h1>
        <p className="mt-1 text-sm text-muted">Invite-only. Four seats, no waiting list.</p>
        <form className="mt-5 flex flex-col gap-3" onSubmit={f.submit}>
          <input
            className="input"
            type="email"
            name="email"
            autoComplete="username"
            placeholder="you@example.com"
            value={f.email}
            onChange={(e) => f.setEmail(e.target.value)}
            required
          />
          <input
            className="input"
            type="password"
            name="password"
            autoComplete="current-password"
            placeholder="password"
            value={f.password}
            onChange={(e) => f.setPassword(e.target.value)}
            required
          />
          {f.error && <p className="text-sm text-danger">{f.error}</p>}
          <button className="btn-primary" type="submit" disabled={f.isPending}>
            {f.isPending ? "Signing in…" : "Sign in"}
          </button>
        </form>
        <p className="mt-4 text-sm text-muted">
          First time, or forgot it?{" "}
          <Link href="/reset" className="text-accent-2 underline">
            Set a password
          </Link>
        </p>
      </div>
    </div>
  );
}
