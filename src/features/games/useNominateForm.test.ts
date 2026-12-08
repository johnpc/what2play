import { describe, expect, it } from "vitest";
import { draftFromSteam, toInsert, validateDraft } from "./useNominateForm";
import type { SteamGameDetails } from "@/lib/steam";

const steam: SteamGameDetails = {
  appid: 1,
  title: "Deep Rock Galactic",
  shortDescription: "Dwarves. Rocks. Co-op.",
  headerImage: "https://x/h.jpg",
  storeUrl: "https://store.steampowered.com/app/1/",
  priceCents: 2999,
  currency: "USD",
  isFree: false,
  discountPct: 50,
  categories: ["Online Co-op"],
  genres: ["Action"],
  coop: true,
  onlineCoop: true,
  multiplayer: true,
};

describe("nominate form", () => {
  it("seeds the draft from Steam and defaults to 4 players", () => {
    expect(draftFromSteam(steam)).toEqual({
      title: "Deep Rock Galactic",
      shortDescription: "Dwarves. Rocks. Co-op.",
      maxPlayers: 4,
      coop: true,
      onlineCoop: true,
      note: "",
    });
    expect(draftFromSteam(null).title).toBe("");
  });

  it("enforces the 4+ player house rule and a title", () => {
    expect(validateDraft({ ...draftFromSteam(steam), maxPlayers: 2 })).toMatch(/4 players/);
    expect(validateDraft({ ...draftFromSteam(null) })).toMatch(/title/);
    expect(validateDraft(draftFromSteam(steam))).toBeNull();
  });

  it("builds the insert row with the Steam snapshot and the nominator", () => {
    const row = toInsert({ ...draftFromSteam(steam), note: "  pick me  " }, steam, "u1");
    expect(row).toMatchObject({
      steam_appid: 1,
      title: "Deep Rock Galactic",
      price_cents: 2999,
      discount_pct: 50,
      coop: true,
      online_coop: true,
      max_players: 4,
      note: "pick me",
      nominated_by: "u1",
    });
    expect(toInsert(draftFromSteam(null), null, "u1").steam_appid).toBeNull();
  });
});
