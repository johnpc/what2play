"use client";

import { useState, type FormEvent } from "react";
import { useSession } from "./useSession";
import { changePassword, describeAuthFailure } from "./authApi";
import { useProfiles, useRenameProfile } from "@/features/profile/useProfiles";

export function AccountPanel() {
  const { user, signOut } = useSession();
  if (!user) return null;
  return (
    <div className="mx-auto flex max-w-md flex-col gap-5">
      <h1 className="text-3xl font-bold">Account</h1>
      <p className="text-muted">{user.email}</p>
      <DisplayName userId={user.id} />
      <ChangePassword />
      <button className="btn-danger self-start" onClick={() => void signOut()}>
        Sign out
      </button>
    </div>
  );
}

function DisplayName({ userId }: { userId: string }) {
  const { nameOf } = useProfiles();
  const rename = useRenameProfile(userId);
  const [name, setName] = useState<string | null>(null);
  const current = name ?? nameOf(userId);
  return (
    <form
      className="card flex flex-col gap-3 p-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (current.trim()) rename.mutate(current.trim().slice(0, 40));
      }}
    >
      <label className="flex flex-col gap-1 text-sm">
        Display name (what the others see)
        <input className="input" value={current} onChange={(e) => setName(e.target.value)} maxLength={40} />
      </label>
      <button className="btn-ghost self-start" type="submit" disabled={rename.isPending}>
        Save name
      </button>
    </form>
  );
}

function ChangePassword() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const submit = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    const failure = await changePassword(current, next);
    setMsg(failure ? { ok: false, text: describeAuthFailure(failure) } : { ok: true, text: "Password changed." });
    if (!failure) {
      setCurrent("");
      setNext("");
    }
  };
  return (
    <form className="card flex flex-col gap-3 p-5" onSubmit={submit}>
      <p className="text-sm">Change password</p>
      <input
        className="input"
        type="password"
        autoComplete="current-password"
        placeholder="current password"
        value={current}
        onChange={(e) => setCurrent(e.target.value)}
        required
      />
      <input
        className="input"
        type="password"
        autoComplete="new-password"
        placeholder="new password (10+ characters)"
        value={next}
        onChange={(e) => setNext(e.target.value)}
        minLength={10}
        required
      />
      {msg && <p className={`text-sm ${msg.ok ? "text-accent" : "text-danger"}`}>{msg.text}</p>}
      <button className="btn-ghost self-start" type="submit">
        Update password
      </button>
    </form>
  );
}
