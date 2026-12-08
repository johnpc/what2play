import { backend, unwrap } from "@/lib/backend";
import type { GameInsert, GameRow, GameUpdate } from "@/lib/database.types";

export const GAMES_KEY = ["games"] as const;

export async function fetchGames(): Promise<GameRow[]> {
  return unwrap(await backend().from("games").select("*").order("created_at", { ascending: false }));
}

export async function insertGame(game: GameInsert): Promise<GameRow> {
  return unwrap(await backend().from("games").insert(game).select().single());
}

export async function updateGame(id: string, patch: GameUpdate): Promise<GameRow> {
  return unwrap(await backend().from("games").update(patch).eq("id", id).select().single());
}

export async function deleteGame(id: string): Promise<void> {
  const { error } = await backend().from("games").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function unplayGame(id: string): Promise<void> {
  const { error } = await backend().rpc("unplay_game", { p_game: id });
  if (error) throw new Error(error.message);
}
