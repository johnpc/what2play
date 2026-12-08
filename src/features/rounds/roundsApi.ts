import { backend, unwrap } from "@/lib/backend";
import type { BallotPayload, BallotRow, RoundGameRow, RoundRow, VotingMethod } from "@/lib/database.types";

export const ROUNDS_KEY = ["rounds"] as const;
export const roundKey = (id: string) => ["rounds", id] as const;

export type RoundDetail = {
  round: RoundRow;
  gameIds: string[];
  ballots: BallotRow[];
  voters: { user_id: string; updated_at: string }[];
};

export async function fetchRounds(): Promise<RoundRow[]> {
  return unwrap(await backend().from("rounds").select("*").order("created_at", { ascending: false }));
}

export async function fetchRoundDetail(id: string): Promise<RoundDetail> {
  const db = backend();
  const [round, games, ballots, voters] = await Promise.all([
    db.from("rounds").select("*").eq("id", id).single(),
    db.from("round_games").select("*").eq("round_id", id),
    db.from("ballots").select("*").eq("round_id", id),
    db.rpc("round_voters", { p_round: id }),
  ]);
  return {
    round: unwrap(round),
    gameIds: unwrap<RoundGameRow[]>(games).map((g) => g.game_id),
    ballots: unwrap(ballots),
    voters: unwrap(voters),
  };
}

export async function createRound(input: {
  title: string;
  method: VotingMethod;
  secret: boolean;
  gameIds: string[];
}): Promise<string> {
  return unwrap(
    await backend().rpc("create_round", {
      p_title: input.title,
      p_method: input.method,
      p_secret: input.secret,
      p_game_ids: input.gameIds,
    }),
  );
}

export async function saveBallot(roundId: string, payload: BallotPayload): Promise<BallotRow> {
  return unwrap(
    await backend()
      .from("ballots")
      .upsert({ round_id: roundId, payload }, { onConflict: "round_id,user_id" })
      .select()
      .single(),
  );
}

export async function closeRound(roundId: string, winnerGameId: string): Promise<void> {
  const { error } = await backend().rpc("close_round", { p_round: roundId, p_winner: winnerGameId });
  if (error) throw new Error(error.message);
}

export async function deleteRound(roundId: string): Promise<void> {
  const { error } = await backend().from("rounds").delete().eq("id", roundId);
  if (error) throw new Error(error.message);
}
