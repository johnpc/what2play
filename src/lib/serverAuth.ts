/**
 * Optional gate for the Steam proxy routes. When the ACCESS_KEY environment variable is set
 * (`npm run set-key`), the browser must send the same value in a header; when it isn't, the
 * routes are open, like the rest of the app.
 */
export const ACCESS_HEADER = "x-access-key";

export function hasAccess(request: Request): boolean {
  const expected = process.env.ACCESS_KEY ?? "";
  if (expected === "") return true;
  return request.headers.get(ACCESS_HEADER) === expected;
}

export const unauthorized = (): Response =>
  Response.json({ error: "Open the app from the shared link first" }, { status: 401 });
