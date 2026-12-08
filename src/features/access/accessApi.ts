import { backend, unwrap } from "@/lib/backend";
import type { MemberRow } from "@/lib/database.types";

export async function fetchMembers(key: string): Promise<MemberRow[]> {
  return unwrap(await backend().rpc("list_members", { p_key: key }));
}
