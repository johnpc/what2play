import { describe, expect, it } from "vitest";
import { computeResults } from "./results";
import type { BallotRow } from "@/lib/database.types";

const ballot = (user: string, payload: BallotRow["payload"]): BallotRow => ({
  round_id: "r",
  user_id: user,
  payload,
  created_at: "",
  updated_at: "",
});

describe("computeResults", () => {
  it("approval: counts ticks", () => {
    const r = computeResults(
      "approval",
      ["a", "b"],
      [ballot("u1", { approved: ["a", "b"] }), ballot("u2", { approved: ["a"] })],
    );
    expect(r.winners).toEqual(["a"]);
    expect(r.scores[0]).toEqual({ gameId: "a", score: 2 });
  });

  it("points: sums the budget", () => {
    const r = computeResults(
      "points",
      ["a", "b"],
      [ballot("u1", { points: { a: 3, b: 7 } }), ballot("u2", { points: { a: 5 } })],
    );
    expect(r.winners).toEqual(["a"]);
  });

  it("ranked: headline is IRV, with Borda and Condorcet alongside", () => {
    const rankings = [
      ["a", "b", "c"],
      ["a", "b", "c"],
      ["c", "b", "a"],
      ["c", "b", "a"],
      ["b", "a", "c"],
    ];
    const r = computeResults(
      "ranked",
      ["a", "b", "c"],
      rankings.map((rk, i) => ballot(`u${i}`, { ranking: rk })),
    );
    expect(r.irv?.winner).toBe(r.winners[0]);
    expect(r.condorcet).toBe("b");
    expect(r.borda?.[0].gameId).toBe("b");
    expect(r.scores.map((s) => s.gameId).sort()).toEqual(["a", "b", "c"]);
  });

  it("ranked: no ballots means no winner", () => {
    expect(computeResults("ranked", ["a", "b"], []).winners).toEqual([]);
  });
});
