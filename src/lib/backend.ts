import { createClient } from "@aws-amplifygen3/backend-client-js";
import type { Database } from "./database.types";

type Backend = ReturnType<typeof createClient<Database>>;

let client: Backend | undefined;

/**
 * The one browser client. There are no user accounts: every call is `anon` and passes the shared
 * access key to a database function, which is the only thing granted to anon (see migrations/).
 */
export function backend(): Backend {
  if (!client) {
    client = createClient<Database>(process.env.AMPLIFY_BACKEND_URL!, process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY!);
  }
  return client;
}

/** Narrow a `{ data, error }` result into data, throwing a plain Error for react-query. */
export function unwrap<T>(result: { data: T | null; error: { message: string; code?: string } | null }): T {
  if (result.error)
    throw new Error(result.error.code === "28000" ? "That link is no longer valid." : result.error.message);
  if (result.data === null) throw new Error("No data returned");
  return result.data;
}
