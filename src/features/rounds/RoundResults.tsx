"use client";

import type { GameRow } from "@/lib/database.types";
import type { RoundResults as Results } from "./results";
import type { Score } from "./tally";

type Props = { results: Results; gamesById: Map<string, GameRow>; voterCount: number };

const name = (gamesById: Map<string, GameRow>, id: string): string => gamesById.get(id)?.title ?? "?";

function ScoreBars({ scores, gamesById, unit }: { scores: Score[]; gamesById: Map<string, GameRow>; unit: string }) {
  const max = Math.max(1, ...scores.map((s) => s.score));
  return (
    <ul className="flex flex-col gap-2">
      {scores.map((s) => (
        <li key={s.gameId} className="flex items-center gap-3">
          <span className="w-40 truncate text-sm">{name(gamesById, s.gameId)}</span>
          <div className="h-3 flex-1 overflow-hidden rounded-full bg-panel-2">
            <div className="h-full rounded-full bg-accent-2" style={{ width: `${(s.score / max) * 100}%` }} />
          </div>
          <span className="w-16 text-right font-mono text-sm text-muted">
            {s.score} {unit}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function RoundResults({ results, gamesById, voterCount }: Props) {
  const unit = results.method === "approval" ? "✓" : results.method === "points" ? "pts" : "votes";
  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="text-sm text-muted">
          {voterCount} ballot{voterCount === 1 ? "" : "s"} ·{" "}
          {results.method === "ranked"
            ? "instant-runoff final round"
            : results.method === "approval"
              ? "approvals"
              : "points"}
        </p>
        <ScoreBars scores={results.scores} gamesById={gamesById} unit={unit} />
      </div>

      {results.irv && results.borda && (
        <details className="card p-4">
          <summary className="cursor-pointer font-semibold">How other methods would have called it</summary>
          <div className="mt-3 flex flex-col gap-4 text-sm">
            <div>
              <p className="mb-1 text-muted">Instant-runoff, round by round</p>
              <ol className="flex flex-col gap-1">
                {results.irv.rounds.map((r, i) => (
                  <li key={i} className="font-mono text-xs">
                    R{i + 1}: {r.counts.map((c) => `${name(gamesById, c.gameId)} ${c.score}`).join(" · ")}
                    {r.eliminated && <span className="text-danger"> → out: {name(gamesById, r.eliminated)}</span>}
                  </li>
                ))}
              </ol>
            </div>
            <div>
              <p className="mb-1 text-muted">Borda count (first choice scores most)</p>
              <ScoreBars scores={results.borda} gamesById={gamesById} unit="pts" />
            </div>
            <p>
              <span className="text-muted">Condorcet winner (beats everyone head-to-head): </span>
              {results.condorcet ? (
                <strong>{name(gamesById, results.condorcet)}</strong>
              ) : (
                <em>none, it&apos;s a cycle</em>
              )}
            </p>
          </div>
        </details>
      )}
    </div>
  );
}
