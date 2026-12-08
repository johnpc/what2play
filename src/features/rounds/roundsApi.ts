import { backend, unwrap } from "@/lib/backend";
import type { BallotPayload, RoundDetail, RoundRow, VotingMethod } from "@/lib/database.types";

export const ROUNDS_KEY = ["rounds"] as const;
export const roundKey = (id: string) => ["rounds", id] as const;
export type { RoundDetail };

type Id = { key: string; me: string };

export async function fetchRounds(key: string): Promise<RoundRow[]> {
  return unwrap(await backend().rpc("list_rounds", { p_key: key }));
}

export async function fetchRoundDetail(id: Id, roundId: string): Promise<RoundDetail> {
  return unwrap(await backend().rpc("round_detail", { p_key: id.key, p_me: id.me, p_round: roundId }));
}

export async function createRound(
  id: Id,
  input: { title: string; method: VotingMethod; secret: boolean; gameIds: string[] },
): Promise<string> {
  return unwrap(
    await backend().rpc("create_round", {
      p_key: id.key,
      p_me: id.me,
      p_title: input.title,
      p_method: input.method,
      p_secret: input.secret,
      p_game_ids: input.gameIds,
    }),
  );
}

export async function castBallot(id: Id, roundId: string, payload: BallotPayload): Promise<void> {
  const { error } = await backend().rpc("cast_ballot", {
    p_key: id.key,
    p_me: id.me,
    p_round: roundId,
    p_payload: payload,
  });
  if (error) throw new Error(error.message);
}

export async function closeRound(key: string, roundId: string, winnerGameId: string): Promise<void> {
  const { error } = await backend().rpc("close_round", { p_key: key, p_round: roundId, p_winner: winnerGameId });
  if (error) throw new Error(error.message);
}

export async function deleteRound(id: Id, roundId: string): Promise<void> {
  const { error } = await backend().rpc("delete_round", { p_key: id.key, p_me: id.me, p_round: roundId });
  if (error) throw new Error(error.message);
}
