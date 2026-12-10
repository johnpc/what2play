import { afterEach, describe, expect, it } from "vitest";
import { ACCESS_HEADER, hasAccess } from "./serverAuth";

const req = (key?: string) =>
  new Request("https://x/api", { headers: key === undefined ? {} : { [ACCESS_HEADER]: key } });

describe("hasAccess", () => {
  const original = process.env.ACCESS_KEY;
  afterEach(() => {
    if (original === undefined) delete process.env.ACCESS_KEY;
    else process.env.ACCESS_KEY = original;
  });

  it("is open when no key is configured", () => {
    delete process.env.ACCESS_KEY;
    expect(hasAccess(req())).toBe(true);
    process.env.ACCESS_KEY = "";
    expect(hasAccess(req("anything"))).toBe(true);
  });

  it("requires the exact key when one is configured", () => {
    process.env.ACCESS_KEY = "secret";
    expect(hasAccess(req("secret"))).toBe(true);
    expect(hasAccess(req("nope"))).toBe(false);
    expect(hasAccess(req())).toBe(false);
  });
});
