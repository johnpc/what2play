import { createClient } from "@aws-amplifygen3/backend-client-js";
import type { Database } from "./database.types";

type Backend = ReturnType<typeof createClient<Database>>;

let client: Backend | undefined;

/**
 * The one browser client. Call it only from client code (effects, handlers, react-query fns):
 * a server render has no browser session.
 *
 * `sessionStore: 'cookie'` keeps the token-mode session in a first-party cookie so the
 * Next.js route handlers (the Steam proxy) can verify the caller with createServerAuth.
 */
export function backend(): Backend {
  if (!client) {
    client = createClient<Database>(process.env.AMPLIFY_BACKEND_URL!, process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY!, {
      auth: { sessionStore: "cookie" },
    });
  }
  return client;
}

/** Narrow a `{ data, error }` result into data, throwing a plain Error for react-query. */
export function unwrap<T>(result: { data: T | null; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  if (result.data === null) throw new Error("No data returned");
  return result.data;
}
