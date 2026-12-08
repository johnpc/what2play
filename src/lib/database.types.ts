// Hand-written to match migrations/. All access goes through the functions below (the tables
// have no grants), so `Tables` only documents the row shapes the functions return.

export type VotingMethod = "approval" | "ranked" | "points";
export type RoundStatus = "open" | "closed";

export type MemberRow = { name: string; sort_order: number };

export type GameRow = {
  id: string;
  steam_appid: number | null;
  title: string;
  short_description: string;
  header_image: string | null;
  store_url: string | null;
  price_cents: number | null;
  price_currency: string | null;
  is_free: boolean;
  discount_pct: number;
  categories: string[];
  genres: string[];
  coop: boolean;
  online_coop: boolean;
  max_players: number;
  note: string;
  nominated_by: string;
  played_at: string | null;
  created_at: string;
  updated_at: string;
};

/** What nominate_game accepts (the nominator comes from the identity, not the payload). */
export type GameInput = Omit<GameRow, "id" | "nominated_by" | "played_at" | "created_at" | "updated_at">;

export type RoundRow = {
  id: string;
  title: string;
  method: VotingMethod;
  status: RoundStatus;
  secret: boolean;
  created_by: string;
  winner_game_id: string | null;
  created_at: string;
  closed_at: string | null;
  updated_at: string;
};

export type BallotPayload = { approved: string[] } | { ranking: string[] } | { points: Record<string, number> };

export type BallotRow = {
  round_id: string;
  voter: string;
  payload: BallotPayload;
  created_at: string;
  updated_at: string;
};

export type RoundDetail = {
  round: RoundRow;
  game_ids: string[];
  ballots: BallotRow[];
  voters: { voter: string; updated_at: string }[];
};

type Fn<Args, Returns> = { Args: Args; Returns: Returns };
type Keyed<T = unknown> = { p_key: string } & T;
type Me<T = unknown> = Keyed<{ p_me: string } & T>;

export type Database = {
  public: {
    Tables: Record<string, never>;
    Views: Record<string, never>;
    Functions: {
      list_members: Fn<Keyed, MemberRow[]>;
      list_games: Fn<Keyed, GameRow[]>;
      nominate_game: Fn<Me<{ p_game: GameInput }>, GameRow>;
      delete_game: Fn<Me<{ p_game: string }>, undefined>;
      unplay_game: Fn<Keyed<{ p_game: string }>, undefined>;
      list_rounds: Fn<Keyed, RoundRow[]>;
      round_detail: Fn<Me<{ p_round: string }>, RoundDetail>;
      create_round: Fn<
        Me<{ p_title: string; p_method: VotingMethod; p_secret: boolean; p_game_ids: string[] }>,
        string
      >;
      cast_ballot: Fn<Me<{ p_round: string; p_payload: BallotPayload }>, undefined>;
      close_round: Fn<Keyed<{ p_round: string; p_winner: string }>, undefined>;
      delete_round: Fn<Me<{ p_round: string }>, undefined>;
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
