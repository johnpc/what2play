import { backend, unwrap } from "@/lib/backend";
import type { ProfileRow } from "@/lib/database.types";
import type { SessionUser } from "@/features/auth/authApi";

export const PROFILES_KEY = ["profiles"] as const;

export async function fetchProfiles(): Promise<ProfileRow[]> {
  return unwrap(await backend().from("profiles").select("*").order("display_name"));
}

/** Creates the member's profile row at first sign-in (a migration can't trigger on auth.user). */
export async function ensureProfile(user: SessionUser): Promise<void> {
  const fallback = user.name || user.email.split("@")[0] || "friend";
  await backend()
    .from("profiles")
    .upsert({ id: user.id, display_name: fallback.slice(0, 40) }, { onConflict: "id", ignoreDuplicates: true });
}

export async function renameProfile(id: string, displayName: string): Promise<ProfileRow> {
  return unwrap(await backend().from("profiles").update({ display_name: displayName }).eq("id", id).select().single());
}
