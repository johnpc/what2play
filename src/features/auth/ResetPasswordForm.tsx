"use client";

import Link from "next/link";
import { useResetPasswordForm } from "./useResetPasswordForm";

/** Two phases: request an email (no token in the URL), or set the new password (?token=). */
export function ResetPasswordForm() {
  const f = useResetPasswordForm();
  return (
    <div className="mx-auto mt-10 max-w-sm">
      <div className="card p-6">
        <h1 className="text-2xl font-bold">{f.phase === "request" ? "Set a password" : "Choose a new password"}</h1>
        {f.phase === "request" && (
          <p className="mt-1 text-sm text-muted">
            New here or forgot it? Enter your email and we&apos;ll send a link. The email comes from
            &ldquo;what2play&rdquo;.
          </p>
        )}
        {f.done ? (
          <p className="mt-5 text-accent">{f.done}</p>
        ) : (
          <form className="mt-5 flex flex-col gap-3" onSubmit={f.submit}>
            {f.phase === "request" ? (
              <input
                className="input"
                type="email"
                autoComplete="username"
                placeholder="you@example.com"
                value={f.email}
                onChange={(e) => f.setEmail(e.target.value)}
                required
              />
            ) : (
              <input
                className="input"
                type="password"
                autoComplete="new-password"
                placeholder="new password (10+ characters)"
                value={f.password}
                onChange={(e) => f.setPassword(e.target.value)}
                minLength={10}
                required
              />
            )}
            {f.error && <p className="text-sm text-danger">{f.error}</p>}
            <button className="btn-primary" type="submit" disabled={f.isPending}>
              {f.isPending ? "…" : f.phase === "request" ? "Email me a link" : "Save password & sign in"}
            </button>
          </form>
        )}
        <p className="mt-4 text-sm text-muted">
          <Link href="/" className="text-accent-2 underline">
            Back to sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
