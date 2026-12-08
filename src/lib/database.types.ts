// Hand-written to match migrations/. Regenerate with
// `aws amplifygen3 local gen-types --output-file src/lib/database.types.ts` when the schema changes.

export type VotingMethod = "approval" | "ranked" | "points";
export type RoundStatus = "open" | "closed";

export type ProfileRow = {
  id: string;
  display_name: string;
  created_at: string;
  updated_at: string;
};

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

export type GameInsert = Omit<GameRow, "id" | "played_at" | "created_at" | "updated_at">;
export type GameUpdate = Partial<Omit<GameInsert, "nominated_by">>;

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

export type RoundGameRow = { round_id: string; game_id: string };

export type BallotPayload = { approved: string[] } | { ranking: string[] } | { points: Record<string, number> };

export type BallotRow = {
  round_id: string;
  user_id: string;
  payload: BallotPayload;
  created_at: string;
  updated_at: string;
};

type Table<Row, Insert, Update> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      profiles: Table<ProfileRow, Pick<ProfileRow, "id" | "display_name">, Partial<Pick<ProfileRow, "display_name">>>;
      games: Table<GameRow, GameInsert, GameUpdate>;
      rounds: Table<
        RoundRow,
        Pick<RoundRow, "title" | "method" | "secret"> & Partial<Pick<RoundRow, "created_by">>,
        never
      >;
      round_games: Table<RoundGameRow, RoundGameRow, never>;
      ballots: Table<
        BallotRow,
        Pick<BallotRow, "round_id" | "payload"> & Partial<Pick<BallotRow, "user_id">>,
        Pick<BallotRow, "payload">
      >;
    };
    Views: Record<string, never>;
    Functions: {
      round_voters: {
        Args: { p_round: string };
        Returns: { user_id: string; updated_at: string }[];
      };
      create_round: {
        Args: { p_title: string; p_method: VotingMethod; p_secret: boolean; p_game_ids: string[] };
        Returns: string;
      };
      close_round: { Args: { p_round: string; p_winner: string }; Returns: undefined };
      unplay_game: { Args: { p_game: string }; Returns: undefined };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
