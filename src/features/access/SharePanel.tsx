"use client";

import { useState } from "react";
import { useAccess } from "./useAccess";
import { shareLink } from "./accessStore";

/** The "who am I" page: switch name, copy the invite link, or forget this device. */
export function SharePanel() {
  const { key, me, members, setMe, forget } = useAccess();
  const [copied, setCopied] = useState(false);
  const link = key ? shareLink(window.location.origin, key) : "";
  return (
    <div className="mx-auto flex max-w-md flex-col gap-5">
      <h1 className="text-3xl font-bold">You</h1>
      <div className="card flex flex-col gap-3 p-5">
        <p className="text-sm text-muted">Voting as</p>
        <div className="grid grid-cols-2 gap-2">
          {members.map((m) => (
            <button key={m.name} className={m.name === me ? "btn-primary" : "btn-ghost"} onClick={() => setMe(m.name)}>
              {m.name}
            </button>
          ))}
        </div>
      </div>
      <div className="card flex flex-col gap-3 p-5">
        <p className="text-sm text-muted">Invite link (anyone with it can nominate and vote)</p>
        <code className="break-all rounded-lg bg-ink p-2 text-xs">{link}</code>
        <button
          className="btn-ghost self-start"
          onClick={() => {
            void navigator.clipboard.writeText(link).then(() => setCopied(true));
          }}
        >
          {copied ? "Copied" : "Copy link"}
        </button>
      </div>
      <button className="btn-danger self-start" onClick={forget}>
        Forget this device
      </button>
    </div>
  );
}
