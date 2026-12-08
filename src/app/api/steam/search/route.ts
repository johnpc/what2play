import { parseSearch } from "@/lib/steam";
import { requireUserId, unauthorized } from "@/lib/serverAuth";

const STEAM_SEARCH = "https://store.steampowered.com/api/storesearch/";

export async function GET(request: Request): Promise<Response> {
  if (!(await requireUserId(request))) return unauthorized();
  const term = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (term.length < 2) return Response.json({ hits: [] });

  const url = `${STEAM_SEARCH}?term=${encodeURIComponent(term)}&l=en&cc=US`;
  const res = await fetch(url, { next: { revalidate: 3600 } });
  if (!res.ok) return Response.json({ error: "Steam search failed" }, { status: 502 });
  return Response.json({ hits: parseSearch(await res.json()) });
}
