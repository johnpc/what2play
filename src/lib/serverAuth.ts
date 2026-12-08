/**
 * The Steam proxy routes are for the four members only. The browser sends the shared access key
 * in a header; the server compares it with the ACCESS_KEY environment variable (set per Amplify
 * environment with `aws amplifygen3 var set ACCESS_KEY --secret`, or in .env.local for `next dev`).
 */
export const ACCESS_HEADER = "x-access-key";

export function hasAccess(request: Request): boolean {
  const expected = process.env.ACCESS_KEY;
  const given = request.headers.get(ACCESS_HEADER);
  return Boolean(expected) && given === expected;
}

export const unauthorized = (): Response =>
  Response.json({ error: "Open the app from the shared link first" }, { status: 401 });
