import type { BallotPayload, VotingMethod } from "@/lib/database.types";

export const POINTS_BUDGET = 10;

export const METHODS: { id: VotingMethod; name: string; blurb: string }[] = [
  {
    id: "approval",
    name: "Approval",
    blurb: "Tick every game you'd happily play. Most ticks wins. Fast and hard to game.",
  },
  {
    id: "ranked",
    name: "Ranked choice",
    blurb: "Order the games. Decided by instant-runoff; Borda and Condorcet shown for comparison.",
  },
  {
    id: "points",
    name: "10 points",
    blurb: `Spend ${POINTS_BUDGET} points across games however you like. Lets you shout for a favourite.`,
  },
];

export const emptyBallot = (method: VotingMethod): BallotPayload => {
  if (method === "approval") return { approved: [] };
  if (method === "ranked") return { ranking: [] };
  return { points: {} };
};

export const approvedOf = (p: BallotPayload | undefined): string[] => (p && "approved" in p ? p.approved : []);
export const rankingOf = (p: BallotPayload | undefined): string[] => (p && "ranking" in p ? p.ranking : []);
export const pointsOf = (p: BallotPayload | undefined): Record<string, number> => (p && "points" in p ? p.points : {});

export const pointsSpent = (points: Record<string, number>): number =>
  Object.values(points).reduce((sum, n) => sum + n, 0);

/** A ballot counts as cast when it expresses at least one preference. */
export function isCast(method: VotingMethod, p: BallotPayload): boolean {
  if (method === "approval") return approvedOf(p).length > 0;
  if (method === "ranked") return rankingOf(p).length > 0;
  return pointsSpent(pointsOf(p)) > 0;
}

export const toggleApproved = (list: string[], id: string): string[] =>
  list.includes(id) ? list.filter((x) => x !== id) : [...list, id];

export function moveInRanking(list: string[], id: string, delta: -1 | 1): string[] {
  const i = list.indexOf(id);
  const j = i + delta;
  if (i < 0 || j < 0 || j >= list.length) return list;
  const next = [...list];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

export function setPoints(points: Record<string, number>, id: string, value: number): Record<string, number> {
  const clamped = Math.max(0, Math.floor(value));
  const others = pointsSpent({ ...points, [id]: 0 });
  const allowed = Math.min(clamped, POINTS_BUDGET - others);
  const next = { ...points, [id]: allowed };
  if (allowed === 0) delete next[id];
  return next;
}
