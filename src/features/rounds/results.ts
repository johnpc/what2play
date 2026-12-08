import type { BallotRow, VotingMethod } from "@/lib/database.types";
import { approvedOf, pointsOf, rankingOf } from "./ballot";
import {
  approvalTally,
  bordaTally,
  condorcetWinner,
  instantRunoff,
  leaders,
  pointsTally,
  type IrvResult,
  type Score,
} from "./tally";

export type RoundResults = {
  method: VotingMethod;
  /** Scores by the round's own method, best first. */
  scores: Score[];
  /** Winner(s) by the round's method; several on a tie, none with no votes. */
  winners: string[];
  /** Ranked rounds only: the alternative counts, to compare methods. */
  irv?: IrvResult;
  borda?: Score[];
  condorcet?: string | null;
};

export function computeResults(method: VotingMethod, gameIds: string[], ballots: BallotRow[]): RoundResults {
  if (method === "approval") {
    const scores = approvalTally(
      gameIds,
      ballots.map((b) => approvedOf(b.payload)),
    );
    return { method, scores, winners: leaders(scores) };
  }
  if (method === "points") {
    const scores = pointsTally(
      gameIds,
      ballots.map((b) => pointsOf(b.payload)),
    );
    return { method, scores, winners: leaders(scores) };
  }
  const rankings = ballots.map((b) => rankingOf(b.payload)).filter((r) => r.length > 0);
  const irv = instantRunoff(gameIds, rankings);
  const borda = bordaTally(gameIds, rankings);
  const condorcet = condorcetWinner(gameIds, rankings);
  // Present IRV's final-round counts as the headline scores.
  const finalCounts = irv.rounds.at(-1)?.counts ?? [];
  const eliminated = gameIds
    .filter((id) => !finalCounts.some((c) => c.gameId === id))
    .map((gameId) => ({ gameId, score: 0 }));
  return {
    method,
    scores: [...finalCounts, ...eliminated],
    winners: irv.winner ? [irv.winner] : [],
    irv,
    borda,
    condorcet,
  };
}
