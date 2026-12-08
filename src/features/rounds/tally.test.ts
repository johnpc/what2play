import { describe, expect, it } from "vitest";
import { approvalTally, bordaTally, condorcetWinner, instantRunoff, leaders, pointsTally } from "./tally";

const C = ["a", "b", "c", "d"];

describe("approvalTally", () => {
  it("counts each ballot once per game and ignores unknown ids", () => {
    const s = approvalTally(C, [["a", "b", "a"], ["b"], ["zzz", "c"]]);
    expect(s).toEqual([
      { gameId: "b", score: 2 },
      { gameId: "a", score: 1 },
      { gameId: "c", score: 1 },
      { gameId: "d", score: 0 },
    ]);
    expect(leaders(s)).toEqual(["b"]);
  });

  it("reports ties and empty results", () => {
    expect(leaders(approvalTally(C, [["a"], ["b"]]))).toEqual(["a", "b"]);
    expect(leaders(approvalTally(C, []))).toEqual([]);
  });
});

describe("pointsTally", () => {
  it("sums points and clamps negatives", () => {
    const s = pointsTally(C, [{ a: 6, b: 4 }, { a: 1, c: 9, zzz: 5 }, { b: -3 }]);
    expect(s.slice(0, 2)).toEqual([
      { gameId: "c", score: 9 },
      { gameId: "a", score: 7 },
    ]);
  });
});

describe("bordaTally", () => {
  it("gives n-1 points to a first choice", () => {
    const s = bordaTally(C, [
      ["a", "b"],
      ["b", "a"],
    ]);
    expect(s[0]).toEqual({ gameId: "a", score: 5 });
    expect(s[1]).toEqual({ gameId: "b", score: 5 });
  });
});

describe("instantRunoff", () => {
  it("finds a majority winner immediately", () => {
    const r = instantRunoff(C, [["a"], ["a"], ["b"]]);
    expect(r.winner).toBe("a");
    expect(r.rounds).toHaveLength(1);
  });

  it("eliminates the lowest and transfers votes", () => {
    // 2 for a, 2 for b, 1 for c whose second choice is b => b wins round 2
    const r = instantRunoff(C, [["a"], ["a"], ["b"], ["b"], ["c", "b"]]);
    expect(r.rounds[0].eliminated).toBe("d"); // d has 0 first choices
    expect(r.rounds[1].eliminated).toBe("c");
    expect(r.winner).toBe("b");
  });

  it("returns null when no ballots rank anyone", () => {
    expect(instantRunoff(C, [[], []]).winner).toBeNull();
  });

  it("breaks an elimination tie by Borda score", () => {
    // a and b tie on first choices; c prefers b second, so b has the higher Borda and a goes.
    const r = instantRunoff(["a", "b", "c"], [["a"], ["b"], ["c", "b"]]);
    expect(r.rounds[0].eliminated).toBe("a");
    expect(r.winner).toBe("b");
  });
});

describe("condorcetWinner", () => {
  it("finds the pairwise champion even when IRV would not", () => {
    // Classic centre squeeze: b is everybody's second choice.
    const rankings = [
      ["a", "b", "c"],
      ["a", "b", "c"],
      ["c", "b", "a"],
      ["c", "b", "a"],
      ["b", "a", "c"],
    ];
    expect(condorcetWinner(["a", "b", "c"], rankings)).toBe("b");
    expect(instantRunoff(["a", "b", "c"], rankings).winner).not.toBe("b");
  });

  it("returns null for a cycle", () => {
    expect(
      condorcetWinner(
        ["a", "b", "c"],
        [
          ["a", "b", "c"],
          ["b", "c", "a"],
          ["c", "a", "b"],
        ],
      ),
    ).toBeNull();
  });

  it("treats unranked games as last", () => {
    expect(condorcetWinner(["a", "b"], [["a"], ["a"], ["b", "a"]])).toBe("a");
  });
});
