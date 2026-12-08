import { describe, expect, it } from "vitest";
import { readKeyFromUrl, shareLink, stripKeyFromUrl } from "./accessStore";

describe("access link helpers", () => {
  it("reads the key from the query string", () => {
    expect(readKeyFromUrl("?k=abc123")).toBe("abc123");
    expect(readKeyFromUrl("?k=")).toBeNull();
    expect(readKeyFromUrl("")).toBeNull();
  });

  it("strips only the key, keeping path, other params and hash", () => {
    expect(stripKeyFromUrl("https://x.io/rounds/1?k=abc&tab=2#top")).toBe("/rounds/1?tab=2#top");
    expect(stripKeyFromUrl("https://x.io/?k=abc")).toBe("/");
  });

  it("builds the share link", () => {
    expect(shareLink("https://what2play.jpc.io", "a b")).toBe("https://what2play.jpc.io/?k=a%20b");
  });
});
