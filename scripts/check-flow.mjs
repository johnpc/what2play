// End-to-end check of the schema through the Data API, as two members plus a stranger.
// Usage (local stack):
//   AMPLIFY_BACKEND_URL=http://localhost:3001 AMPLIFY_BACKEND_PUBLISHABLE_KEY=hpk_v1.local \
//   ACCESS_KEY= node scripts/check-flow.mjs          (ACCESS_KEY=<key> when the env is locked)
import { createClientFromEnv } from "@aws-amplifygen3/backend-client-js";

const db = createClientFromEnv();
const KEY = process.env.ACCESS_KEY;
const must = (r, what) => {
  if (r.error) throw new Error(`${what}: ${r.error.code ?? ""} ${r.error.message}`);
  return r.data;
};
const assert = (cond, msg) => {
  if (!cond) throw new Error(`ASSERT: ${msg}`);
  console.log("  ok:", msg);
};
const rpc = (fn, args) => db.rpc(fn, { p_key: KEY, ...args });
const A = "John";
const B = "Josh";
const created = { games: [], round: null };

try {
  console.log("access");
  const wrong = await db.rpc("list_members", { p_key: "wrong" });
  if (KEY) assert(wrong.error?.code === "28000", "locked mode: wrong key is refused");
  else assert(!wrong.error, "open mode: any key is accepted");
  assert((await db.from("games").select("*")).error?.code === "42501", "tables are not reachable directly");
  const members = must(await rpc("list_members"), "members");
  assert(members.map((m) => m.name).join() === "John,Josh,James,Yeon", "four members");

  console.log("games");
  const mk = (me, title, extra = {}) =>
    rpc("nominate_game", { p_me: me, p_game: { title, max_players: 4, coop: true, ...extra } });
  const g1 = must(
    await mk(A, "Overcooked 2", { steam_appid: 900000000 + Math.floor(Math.random() * 1e8), genres: ["Casual"] }),
    "A nominates",
  );
  const g2 = must(await mk(B, "Deep Rock"), "B nominates");
  const g3 = must(await mk(A, "Lethal Company"), "A nominates 2");
  created.games.push(g1.id, g2.id, g3.id);
  assert(g1.nominated_by === A && g1.genres[0] === "Casual", "nominator and arrays stored");
  assert((await mk(A, "Portal 2", { max_players: 2 })).error, "2-player game is refused");
  assert(
    (await rpc("nominate_game", { p_me: "Mallory", p_game: { title: "x", max_players: 4 } })).error,
    "unknown member refused",
  );
  assert((await rpc("delete_game", { p_me: B, p_game: g1.id })).error, "B cannot remove A's game");
  assert((await rpc("list_games")).data.length >= 3, "list_games sees them");

  console.log("round (ranked, secret)");
  const roundId = must(
    await rpc("create_round", {
      p_me: A,
      p_title: "Test night",
      p_method: "ranked",
      p_secret: true,
      p_game_ids: [g1.id, g2.id, g3.id],
    }),
    "create round",
  );
  created.round = roundId;
  assert(
    (await rpc("create_round", { p_me: A, p_title: "x", p_method: "ranked", p_secret: true, p_game_ids: [g1.id] }))
      .error,
    "a round needs 2+ games",
  );
  must(
    await rpc("cast_ballot", { p_me: A, p_round: roundId, p_payload: { ranking: [g1.id, g3.id, g2.id] } }),
    "A votes",
  );
  must(await rpc("cast_ballot", { p_me: B, p_round: roundId, p_payload: { ranking: [g2.id, g1.id] } }), "B votes");
  assert(
    (await rpc("cast_ballot", { p_me: B, p_round: roundId, p_payload: { approved: [g1.id] } })).error,
    "wrong ballot shape refused",
  );
  assert(
    (
      await rpc("cast_ballot", {
        p_me: B,
        p_round: roundId,
        p_payload: { ranking: ["00000000-0000-0000-0000-000000000000"] },
      })
    ).error,
    "game outside the round refused",
  );
  const asB = must(await rpc("round_detail", { p_me: B, p_round: roundId }), "detail as B");
  assert(asB.ballots.length === 1 && asB.ballots[0].voter === B, "secret round: B sees only own ballot");
  assert(asB.voters.length === 2, "but sees that both have voted");

  console.log("close");
  assert(
    (await rpc("close_round", { p_round: roundId, p_winner: "00000000-0000-0000-0000-000000000000" })).error,
    "winner must be in the round",
  );
  must(await rpc("close_round", { p_round: roundId, p_winner: g1.id }), "close with g1");
  const after = must(await rpc("round_detail", { p_me: B, p_round: roundId }), "detail after close");
  assert(after.round.status === "closed" && after.round.winner_game_id === g1.id, "closed with winner");
  assert(after.ballots.length === 2, "closed round reveals everyone's ballots");
  assert((await rpc("list_games")).data.find((g) => g.id === g1.id).played_at !== null, "winner marked played");
  assert(
    (await rpc("cast_ballot", { p_me: A, p_round: roundId, p_payload: { ranking: [g2.id] } })).error,
    "ballots frozen after close",
  );
  assert((await rpc("close_round", { p_round: roundId, p_winner: g2.id })).error, "cannot close twice");
  must(await rpc("unplay_game", { p_game: g1.id }), "unplay");
  console.log("\nALL CHECKS PASSED");
} finally {
  console.log("cleanup");
  for (const [me, id] of [
    [A, created.games[0]],
    [B, created.games[1]],
    [A, created.games[2]],
  ])
    if (id) await rpc("delete_game", { p_me: me, p_game: id });
  const left = (await rpc("list_games")).data?.filter((g) => created.games.includes(g.id)).length;
  console.log("  test games left:", left, "(the closed test round stays, now with no games)");
}
