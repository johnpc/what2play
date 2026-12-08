import { parseAppDetails } from "@/lib/steam";
import { requireUserId, unauthorized } from "@/lib/serverAuth";

const STEAM_DETAILS = "https://store.steampowered.com/api/appdetails";
const FILTERS = "basic,price_overview,categories,genres";

export async function GET(request: Request, { params }: { params: Promise<{ appid: string }> }): Promise<Response> {
  if (!(await requireUserId(request))) return unauthorized();
  const appid = Number((await params).appid);
  if (!Number.isInteger(appid) || appid <= 0) {
    return Response.json({ error: "Bad appid" }, { status: 400 });
  }

  const url = `${STEAM_DETAILS}?appids=${appid}&cc=us&l=en&filters=${FILTERS}`;
  const res = await fetch(url, { next: { revalidate: 3600 } });
  if (!res.ok) return Response.json({ error: "Steam details failed" }, { status: 502 });
  const details = parseAppDetails(appid, await res.json());
  if (!details) return Response.json({ error: "Steam has no data for that app" }, { status: 404 });
  return Response.json(details);
}
