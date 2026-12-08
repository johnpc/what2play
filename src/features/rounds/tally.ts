// Pure vote-counting. Every function takes plain arrays so it is trivially unit-testable
// and so the UI can show how different methods would have decided the same ballots.

export type Score = { gameId: string; score: number };

/** Sort by score desc, then id for a stable order. */
const ranked = (scores: Map<string, number>): Score[] =>
  [...scores.entries()]
    .map(([gameId, score]) => ({ gameId, score }))
    .sort((a, b) => b.score - a.score || a.gameId.localeCompare(b.gameId));

/** Every candidate that shares the top score (empty when nobody scored). */
export function leaders(scores: Score[]): string[] {
  if (scores.length === 0 || scores[0].score <= 0) return [];
  return scores.filter((s) => s.score === scores[0].score).map((s) => s.gameId);
}

const zeroed = (candidates: string[]): Map<string, number> => new Map(candidates.map((c) => [c, 0]));

/** Approval: one point per ballot that approves the game. */
export function approvalTally(candidates: string[], ballots: string[][]): Score[] {
  const scores = zeroed(candidates);
  for (const ballot of ballots)
    for (const id of new Set(ballot)) if (scores.has(id)) scores.set(id, scores.get(id)! + 1);
  return ranked(scores);
}

/** Points (cumulative voting): sum of the points each ballot gave the game. */
export function pointsTally(candidates: string[], ballots: Record<string, number>[]): Score[] {
  const scores = zeroed(candidates);
  for (const ballot of ballots)
    for (const [id, pts] of Object.entries(ballot))
      if (scores.has(id)) scores.set(id, scores.get(id)! + Math.max(0, pts));
  return ranked(scores);
}

/** Borda: first choice gets n-1 points, second n-2, ... unranked games get 0. */
export function bordaTally(candidates: string[], rankings: string[][]): Score[] {
  const scores = zeroed(candidates);
  const n = candidates.length;
  for (const ranking of rankings)
    ranking.forEach((id, i) => {
      if (scores.has(id)) scores.set(id, scores.get(id)! + Math.max(0, n - 1 - i));
    });
  return ranked(scores);
}

export type IrvRound = { counts: Score[]; eliminated: string | null };
export type IrvResult = { winner: string | null; rounds: IrvRound[] };

/**
 * Instant-runoff: count first choices among remaining candidates; a majority wins;
 * otherwise eliminate the lowest (ties broken by Borda, then alphabetically) and repeat.
 * Ballots that rank none of the remaining candidates are exhausted and stop counting.
 */
export function instantRunoff(candidates: string[], rankings: string[][]): IrvResult {
  let remaining = [...candidates];
  const rounds: IrvRound[] = [];
  const borda = new Map(bordaTally(candidates, rankings).map((s) => [s.gameId, s.score]));

  while (remaining.length > 0) {
    const scores = zeroed(remaining);
    let active = 0;
    for (const ranking of rankings) {
      const top = ranking.find((id) => scores.has(id));
      if (top !== undefined) {
        scores.set(top, scores.get(top)! + 1);
        active += 1;
      }
    }
    const counts = ranked(scores);
    if (active === 0) {
      rounds.push({ counts, eliminated: null });
      return { winner: null, rounds };
    }
    if (counts[0].score * 2 > active || remaining.length === 1) {
      rounds.push({ counts, eliminated: null });
      return { winner: counts[0].gameId, rounds };
    }
    const low = Math.min(...counts.map((c) => c.score));
    const losers = counts
      .filter((c) => c.score === low)
      .sort((a, b) => (borda.get(a.gameId) ?? 0) - (borda.get(b.gameId) ?? 0) || a.gameId.localeCompare(b.gameId));
    const eliminated = losers[0].gameId;
    rounds.push({ counts, eliminated });
    remaining = remaining.filter((id) => id !== eliminated);
  }
  return { winner: null, rounds };
}

/**
 * Condorcet winner: beats every other candidate head-to-head, or null when none does.
 * A game left off a ballot ranks below every game the ballot did rank.
 */
export function condorcetWinner(candidates: string[], rankings: string[][]): string | null {
  const beats = (a: string, b: string): boolean => {
    let aWins = 0;
    let bWins = 0;
    for (const r of rankings) {
      const ia = r.indexOf(a);
      const ib = r.indexOf(b);
      if (ia === ib) continue; // both unranked
      if (ib === -1 || (ia !== -1 && ia < ib)) aWins += 1;
      else bWins += 1;
    }
    return aWins > bWins;
  };
  return candidates.find((a) => candidates.every((b) => a === b || beats(a, b))) ?? null;
}
