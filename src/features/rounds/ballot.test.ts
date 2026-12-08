import { describe, expect, it } from "vitest";
import { emptyBallot, isCast, moveInRanking, setPoints, toggleApproved } from "./ballot";

describe("ballot helpers", () => {
  it("builds empty ballots per method", () => {
    expect(emptyBallot("approval")).toEqual({ approved: [] });
    expect(emptyBallot("ranked")).toEqual({ ranking: [] });
    expect(emptyBallot("points")).toEqual({ points: {} });
  });

  it("knows when a ballot is cast", () => {
    expect(isCast("approval", { approved: [] })).toBe(false);
    expect(isCast("approval", { approved: ["a"] })).toBe(true);
    expect(isCast("points", { points: { a: 0 } })).toBe(false);
    expect(isCast("points", { points: { a: 3 } })).toBe(true);
  });

  it("toggles approvals", () => {
    expect(toggleApproved(["a"], "b")).toEqual(["a", "b"]);
    expect(toggleApproved(["a", "b"], "a")).toEqual(["b"]);
  });

  it("moves items within a ranking and ignores out-of-range moves", () => {
    expect(moveInRanking(["a", "b", "c"], "c", -1)).toEqual(["a", "c", "b"]);
    expect(moveInRanking(["a", "b", "c"], "a", -1)).toEqual(["a", "b", "c"]);
    expect(moveInRanking(["a", "b", "c"], "zzz", 1)).toEqual(["a", "b", "c"]);
  });

  it("caps points at the budget and drops zeroes", () => {
    expect(setPoints({ a: 7 }, "b", 5)).toEqual({ a: 7, b: 3 });
    expect(setPoints({ a: 7 }, "a", 0)).toEqual({});
    expect(setPoints({}, "a", -4)).toEqual({});
    expect(setPoints({}, "a", 2.9)).toEqual({ a: 2 });
  });
});
