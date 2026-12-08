import { backend, unwrap } from "@/lib/backend";
import type { GameInput, GameRow } from "@/lib/database.types";

export const GAMES_KEY = ["games"] as const;

type Id = { key: string; me: string };

export async function fetchGames(key: string): Promise<GameRow[]> {
  return unwrap(await backend().rpc("list_games", { p_key: key }));
}

export async function nominateGame(id: Id, game: GameInput): Promise<GameRow> {
  return unwrap(await backend().rpc("nominate_game", { p_key: id.key, p_me: id.me, p_game: game }));
}

export async function deleteGame(id: Id, gameId: string): Promise<void> {
  const { error } = await backend().rpc("delete_game", { p_key: id.key, p_me: id.me, p_game: gameId });
  if (error) throw new Error(error.message);
}

export async function unplayGame(key: string, gameId: string): Promise<void> {
  const { error } = await backend().rpc("unplay_game", { p_key: key, p_game: gameId });
  if (error) throw new Error(error.message);
}
