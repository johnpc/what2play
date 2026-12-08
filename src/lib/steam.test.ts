import { describe, expect, it } from "vitest";
import { formatPrice, parseAppDetails, parseSearch } from "./steam";

describe("parseSearch", () => {
  it("keeps apps and drops bundles and malformed items", () => {
    const hits = parseSearch({
      items: [
        {
          type: "app",
          id: 728880,
          name: "Overcooked! 2",
          tiny_image: "https://x/y.jpg",
          price: { final: 2499, currency: "USD" },
        },
        { type: "bundle", id: 1, name: "Bundle" },
        { type: "app", id: "nope", name: "Bad id" },
        { type: "app", id: 42, name: "Free thing" },
      ],
    });
    expect(hits).toEqual([
      { appid: 728880, name: "Overcooked! 2", tinyImage: "https://x/y.jpg", priceCents: 2499, currency: "USD" },
      { appid: 42, name: "Free thing", tinyImage: null, priceCents: null, currency: null },
    ]);
  });

  it("returns [] for garbage", () => {
    expect(parseSearch(null)).toEqual([]);
    expect(parseSearch({ items: "x" })).toEqual([]);
  });
});

describe("parseAppDetails", () => {
  const payload = {
    "448510": {
      success: true,
      data: {
        name: "Overcooked",
        short_description: "Chaotic couch co-op cooking.",
        header_image: "https://x/header.jpg",
        is_free: false,
        price_overview: { final: 1699, currency: "USD", discount_percent: 0 },
        categories: [
          { id: 1, description: "Multi-player" },
          { id: 9, description: "Co-op" },
          { id: 39, description: "Shared/Split Screen Co-op" },
        ],
        genres: [{ id: "4", description: "Casual" }],
      },
    },
  };

  it("normalizes details and derives co-op flags", () => {
    const d = parseAppDetails(448510, payload);
    expect(d).toMatchObject({
      appid: 448510,
      title: "Overcooked",
      priceCents: 1699,
      currency: "USD",
      isFree: false,
      coop: true,
      onlineCoop: false,
      multiplayer: true,
      genres: ["Casual"],
      storeUrl: "https://store.steampowered.com/app/448510/",
    });
    expect(d?.categories).toContain("Co-op");
  });

  it("flags online co-op and handles free games without price_overview", () => {
    const d = parseAppDetails(7, {
      "7": { success: true, data: { name: "Freebie", is_free: true, categories: [{ description: "Online Co-op" }] } },
    });
    expect(d).toMatchObject({ isFree: true, priceCents: null, coop: true, onlineCoop: true, discountPct: 0 });
  });

  it("returns null when Steam has no data", () => {
    expect(parseAppDetails(1, { "1": { success: false } })).toBeNull();
    expect(parseAppDetails(1, null)).toBeNull();
  });
});

describe("formatPrice", () => {
  it("formats currency, free, and unknown", () => {
    expect(formatPrice(2499, "USD", false)).toBe("$24.99");
    expect(formatPrice(null, null, true)).toBe("Free");
    expect(formatPrice(null, null, false)).toBe("");
  });
});
