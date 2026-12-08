import { createServerAuth } from "@aws-amplifygen3/auth-js/server";

/**
 * Resolves the signed-in user's id for a route handler, or null.
 * The browser client stores its session in a first-party cookie (see lib/backend.ts),
 * which createServerAuth forwards to the backend for verification.
 */
export async function requireUserId(request: Request): Promise<string | null> {
  const baseUrl = process.env.AMPLIFY_BACKEND_URL;
  const publishableKey = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
  if (!baseUrl || !publishableKey) return null;
  const auth = createServerAuth({
    baseUrl: `${baseUrl}/auth`,
    publishableKey,
    headers: request,
    secureCookies: new URL(request.url).protocol === "https:",
  });
  const { data } = await auth.getUser();
  return data.user?.id ?? null;
}

export const unauthorized = (): Response => Response.json({ error: "Sign in first" }, { status: 401 });
