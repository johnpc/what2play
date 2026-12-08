"use client";

import Image from "next/image";
import type { SteamGameDetails } from "@/lib/steam";
import { formatPrice } from "@/lib/steam";
import { MIN_PLAYERS, useNominateForm } from "./useNominateForm";

type Props = { steam: SteamGameDetails | null; onBack: () => void };

export function NominateForm({ steam, onBack }: Props) {
  const f = useNominateForm(steam);
  return (
    <form
      className="card flex flex-col gap-4 p-5"
      onSubmit={(e) => {
        e.preventDefault();
        void f.submit();
      }}
    >
      {steam?.headerImage && (
        <div className="relative aspect-[460/215] overflow-hidden rounded-xl">
          <Image
            src={steam.headerImage}
            alt=""
            fill
            sizes="(max-width: 768px) 100vw, 640px"
            className="object-cover"
            unoptimized
          />
        </div>
      )}
      <div className="flex items-center justify-between text-sm text-muted">
        <span>
          {steam ? `From Steam · ${formatPrice(steam.priceCents, steam.currency, steam.isFree)}` : "Manual entry"}
        </span>
        {steam && !steam.multiplayer && <span className="text-warn">Steam doesn&apos;t list this as multiplayer</span>}
      </div>
      <label className="flex flex-col gap-1 text-sm">
        Title
        <input className="input" value={f.draft.title} onChange={(e) => f.patch({ title: e.target.value })} required />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Description
        <textarea
          className="input min-h-20"
          value={f.draft.shortDescription}
          onChange={(e) => f.patch({ shortDescription: e.target.value })}
        />
      </label>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="flex flex-col gap-1 text-sm">
          Max players (house rule: {MIN_PLAYERS}+)
          <input
            className="input"
            type="number"
            min={MIN_PLAYERS}
            value={f.draft.maxPlayers}
            onChange={(e) => f.patch({ maxPlayers: Number(e.target.value) })}
          />
        </label>
        <label className="flex items-center gap-2 self-end text-sm">
          <input type="checkbox" checked={f.draft.coop} onChange={(e) => f.patch({ coop: e.target.checked })} /> Co-op
        </label>
        <label className="flex items-center gap-2 self-end text-sm">
          <input
            type="checkbox"
            checked={f.draft.onlineCoop}
            onChange={(e) => f.patch({ onlineCoop: e.target.checked })}
          />{" "}
          Online co-op
        </label>
      </div>
      <label className="flex flex-col gap-1 text-sm">
        Why this one? (optional)
        <input
          className="input"
          value={f.draft.note}
          onChange={(e) => f.patch({ note: e.target.value })}
          placeholder="Pitch it in a sentence"
        />
      </label>
      {f.error && <p className="text-sm text-danger">{f.error}</p>}
      <div className="flex justify-between">
        <button type="button" className="btn-ghost" onClick={onBack}>
          ← Back
        </button>
        <button type="submit" className="btn-primary" disabled={f.isPending}>
          {f.isPending ? "Adding…" : "Add to the pool"}
        </button>
      </div>
    </form>
  );
}
