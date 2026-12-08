import { describe, expect, it } from "vitest";
import { draftFromSteam, toInput, validateDraft } from "./useNominateForm";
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

  it("builds the function input with the Steam snapshot", () => {
    const row = toInput({ ...draftFromSteam(steam), note: "  pick me  " }, steam);
    expect(row).toMatchObject({
      steam_appid: 1,
      title: "Deep Rock Galactic",
      price_cents: 2999,
      discount_pct: 50,
      coop: true,
      online_coop: true,
      max_players: 4,
      note: "pick me",
    });
    expect(toInput(draftFromSteam(null), null).steam_appid).toBeNull();
  });
});
