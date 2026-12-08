"use client";

import { METHODS } from "./ballot";
import { useNewRoundForm } from "./useNewRoundForm";
import { GameCard } from "@/features/games/GameCard";
import { LoadState } from "@/components/LoadState";

export function NewRoundForm() {
  const f = useNewRoundForm();
  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        void f.submit();
      }}
    >
      <div className="card flex flex-col gap-4 p-5">
        <label className="flex flex-col gap-1 text-sm">
          Round name
          <input className="input" value={f.title} onChange={(e) => f.setTitle(e.target.value)} required />
        </label>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm">How do we decide?</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {METHODS.map((m) => (
              <label
                key={m.id}
                className={`cursor-pointer rounded-xl border p-3 ${f.method === m.id ? "border-accent bg-accent/10" : "border-line bg-panel-2"}`}
              >
                <input
                  type="radio"
                  name="method"
                  className="sr-only"
                  checked={f.method === m.id}
                  onChange={() => f.setMethod(m.id)}
                />
                <span className="block font-semibold">{m.name}</span>
                <span className="block text-xs text-muted">{m.blurb}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={f.secret} onChange={(e) => f.setSecret(e.target.checked)} />
          Secret ballot (hide everyone&apos;s choices until the round closes)
        </label>
      </div>

      <section>
        <h2 className="mb-2 text-lg font-semibold">
          Games in this round <span className="text-muted">({f.selected.size} picked)</span>
        </h2>
        <LoadState
          isLoading={f.isLoading}
          isError={f.isError}
          onRetry={() => void f.refetch()}
          isEmpty={f.pool.length < 2}
          emptyTitle="Need at least two games in the pool"
          emptyHint="Nominate a couple more first."
        >
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {f.pool.map((g) => (
              <GameCard key={g.id} game={g} compact selected={f.selected.has(g.id)} onClick={() => f.toggle(g.id)} />
            ))}
          </div>
        </LoadState>
      </section>

      {f.error && <p className="text-sm text-danger">{f.error}</p>}
      <button type="submit" className="btn-primary self-end" disabled={!f.canSubmit}>
        Open voting
      </button>
    </form>
  );
}
