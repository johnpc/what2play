// Pure helpers that turn Steam Store API responses into the app's game shape.
// The Store API is public and unauthenticated, but blocks browser CORS, so the
// route handlers under app/api/steam call these on the server.

export type SteamSearchHit = {
  appid: number;
  name: string;
  tinyImage: string | null;
  priceCents: number | null;
  currency: string | null;
};

export type SteamGameDetails = {
  appid: number;
  title: string;
  shortDescription: string;
  headerImage: string | null;
  storeUrl: string;
  priceCents: number | null;
  currency: string | null;
  isFree: boolean;
  discountPct: number;
  categories: string[];
  genres: string[];
  coop: boolean;
  onlineCoop: boolean;
  multiplayer: boolean;
};

type Named = { description?: string };

const COOP_CATEGORIES = ["Co-op", "Online Co-op", "LAN Co-op", "Shared/Split Screen Co-op"];
const ONLINE_COOP_CATEGORIES = ["Online Co-op"];
const MULTIPLAYER_CATEGORIES = [
  "Multi-player",
  "Online PvP",
  "LAN PvP",
  "Shared/Split Screen PvP",
  "Cross-Platform Multiplayer",
];

const names = (list: unknown): string[] =>
  Array.isArray(list)
    ? list
        .map((c: Named) => (typeof c?.description === "string" ? c.description : null))
        .filter((c): c is string => c !== null)
    : [];

const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const str = (v: unknown): string | null => (typeof v === "string" && v.length > 0 ? v : null);

/** store.steampowered.com/api/storesearch → hits. Non-app items (bundles) are dropped. */
export function parseSearch(json: unknown): SteamSearchHit[] {
  const items = (json as { items?: unknown[] } | null)?.items;
  if (!Array.isArray(items)) return [];
  const hits: SteamSearchHit[] = [];
  for (const raw of items) {
    const item = raw as {
      type?: string;
      id?: unknown;
      name?: unknown;
      tiny_image?: unknown;
      price?: { final?: unknown; currency?: unknown };
    };
    if (item.type !== "app") continue;
    const appid = num(item.id);
    const name = str(item.name);
    if (appid === null || name === null) continue;
    hits.push({
      appid,
      name,
      tinyImage: str(item.tiny_image),
      priceCents: num(item.price?.final),
      currency: str(item.price?.currency),
    });
  }
  return hits;
}

/** store.steampowered.com/api/appdetails?appids=N → details, or null when Steam has no data. */
export function parseAppDetails(appid: number, json: unknown): SteamGameDetails | null {
  const entry = (json as Record<string, { success?: boolean; data?: Record<string, unknown> }> | null)?.[String(appid)];
  if (!entry?.success || !entry.data) return null;
  const d = entry.data;
  const title = str(d.name);
  if (title === null) return null;
  const price = d.price_overview as { final?: unknown; currency?: unknown; discount_percent?: unknown } | undefined;
  const categories = names(d.categories);
  const has = (list: string[]): boolean => categories.some((c) => list.includes(c));
  return {
    appid,
    title,
    shortDescription: str(d.short_description) ?? "",
    headerImage: str(d.header_image),
    storeUrl: `https://store.steampowered.com/app/${appid}/`,
    priceCents: num(price?.final),
    currency: str(price?.currency),
    isFree: d.is_free === true,
    discountPct: num(price?.discount_percent) ?? 0,
    categories,
    genres: names(d.genres),
    coop: has(COOP_CATEGORIES),
    onlineCoop: has(ONLINE_COOP_CATEGORIES),
    multiplayer: has(COOP_CATEGORIES) || has(MULTIPLAYER_CATEGORIES),
  };
}

/** "$24.99", "Free", or "" when unknown. */
export function formatPrice(cents: number | null, currency: string | null, isFree: boolean): string {
  if (isFree) return "Free";
  if (cents === null) return "";
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: currency ?? "USD" }).format(cents / 100);
  } catch {
    return `${(cents / 100).toFixed(2)} ${currency ?? ""}`.trim();
  }
}
