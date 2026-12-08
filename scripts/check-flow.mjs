// End-to-end check of the schema + RLS through the Data API, as two real users.
// Usage (local stack):
//   AMPLIFY_BACKEND_URL=http://localhost:3001 AMPLIFY_BACKEND_PUBLISHABLE_KEY=hpk_v1.local \
//   CHECK_EMAIL_A=a@... CHECK_EMAIL_B=b@... CHECK_PASSWORD=... node scripts/check-flow.mjs
// Create the two users first (sign-up is disabled): `aws amplifygen3 local backend user create`.
import { createClientFromEnv } from "@aws-amplifygen3/backend-client-js";

const must = (r, what) => {
  if (r.error) throw new Error(`${what}: ${r.error.code ?? ""} ${r.error.message}`);
  return r.data;
};
const assert = (cond, msg) => {
  if (!cond) throw new Error(`ASSERT: ${msg}`);
  console.log("  ok:", msg);
};

async function signIn(email) {
  const c = createClientFromEnv();
  must(await c.auth.signIn.email({ email, password: process.env.CHECK_PASSWORD }), `sign in ${email}`);
  const { data } = await c.auth.getSession();
  return { c, id: data.session.user.id };
}

const A = await signIn(process.env.CHECK_EMAIL_A);
const B = await signIn(process.env.CHECK_EMAIL_B);
const anon = createClientFromEnv();
const created = { games: [], rounds: [] };

try {
  console.log("profiles");
  must(await A.c.from("profiles").upsert({ id: A.id, display_name: "Alice" }, { onConflict: "id" }), "profile A");
  must(await B.c.from("profiles").upsert({ id: B.id, display_name: "Bob" }, { onConflict: "id" }), "profile B");
  assert((await B.c.from("profiles").select("id")).data.length >= 2, "members see each other's profiles");
  assert((await anon.from("profiles").select("id")).error?.code === "42501", "anon cannot read profiles");

  console.log("games");
  const g1 = must(
    await A.c
      .from("games")
      .insert({ title: "Overcooked 2", max_players: 4, nominated_by: A.id, coop: true })
      .select()
      .single(),
    "A nominates",
  );
  const g2 = must(
    await B.c
      .from("games")
      .insert({ title: "Deep Rock", max_players: 4, nominated_by: B.id, coop: true })
      .select()
      .single(),
    "B nominates",
  );
  const g3 = must(
    await A.c.from("games").insert({ title: "Lethal Company", max_players: 4, nominated_by: A.id }).select().single(),
    "A nominates 2",
  );
  created.games.push(g1.id, g2.id, g3.id);
  const tooFew = await A.c.from("games").insert({ title: "Portal 2", max_players: 2, nominated_by: A.id });
  assert(tooFew.error, "2-player game is refused by the check constraint");
  const spoof = await A.c.from("games").insert({ title: "Spoof", max_players: 4, nominated_by: B.id });
  assert(spoof.error, "A cannot nominate as B");
  const edit = await B.c.from("games").update({ note: "mine now" }).eq("id", g1.id).select();
  assert(edit.data.length === 0, "B cannot edit A's game");
  const playedHack = await A.c.from("games").update({ played_at: new Date().toISOString() }).eq("id", g1.id);
  assert(playedHack.error, "played_at is not client-writable");

  console.log("round (ranked, secret)");
  const roundId = must(
    await A.c.rpc("create_round", {
      p_title: "Test night",
      p_method: "ranked",
      p_secret: true,
      p_game_ids: [g1.id, g2.id, g3.id],
    }),
    "create round",
  );
  created.rounds.push(roundId);
  const tooSmall = await A.c.rpc("create_round", {
    p_title: "x",
    p_method: "ranked",
    p_secret: true,
    p_game_ids: [g1.id],
  });
  assert(tooSmall.error, "a round needs 2+ games");

  must(
    await A.c
      .from("ballots")
      .upsert({ round_id: roundId, payload: { ranking: [g1.id, g3.id, g2.id] } }, { onConflict: "round_id,user_id" }),
    "A votes",
  );
  must(
    await B.c
      .from("ballots")
      .upsert({ round_id: roundId, payload: { ranking: [g2.id, g1.id] } }, { onConflict: "round_id,user_id" }),
    "B votes",
  );
  const badShape = await B.c
    .from("ballots")
    .upsert({ round_id: roundId, payload: { approved: [g1.id] } }, { onConflict: "round_id,user_id" });
  assert(badShape.error, "wrong ballot shape for the method is refused");
  const foreign = await B.c
    .from("ballots")
    .upsert(
      { round_id: roundId, payload: { ranking: ["00000000-0000-0000-0000-000000000000"] } },
      { onConflict: "round_id,user_id" },
    );
  assert(foreign.error, "a game outside the round is refused");
  const forge = await B.c
    .from("ballots")
    .upsert({ round_id: roundId, user_id: A.id, payload: { ranking: [g2.id] } }, { onConflict: "round_id,user_id" });
  assert(forge.error, "B cannot write A's ballot");

  const bSees = must(await B.c.from("ballots").select("user_id").eq("round_id", roundId), "B reads ballots");
  assert(bSees.length === 1 && bSees[0].user_id === B.id, "secret round: B sees only own ballot while open");
  const voters = must(await B.c.rpc("round_voters", { p_round: roundId }), "voters");
  assert(voters.length === 2, "round_voters shows both voted without choices");

  console.log("close");
  const badWinner = await B.c.rpc("close_round", {
    p_round: roundId,
    p_winner: "00000000-0000-0000-0000-000000000000",
  });
  assert(badWinner.error, "winner must be in the round");
  must(await B.c.rpc("close_round", { p_round: roundId, p_winner: g1.id }), "B closes with g1");
  const closed = must(await A.c.from("rounds").select("*").eq("id", roundId).single(), "round after close");
  assert(closed.status === "closed" && closed.winner_game_id === g1.id, "round is closed with winner");
  const played = must(await A.c.from("games").select("played_at").eq("id", g1.id).single(), "game after close");
  assert(played.played_at !== null, "winner marked played");
  const all = must(await B.c.from("ballots").select("user_id").eq("round_id", roundId), "ballots after close");
  assert(all.length === 2, "closed round: everyone's ballots visible");
  const late = await A.c
    .from("ballots")
    .update({ payload: { ranking: [g2.id] } })
    .eq("round_id", roundId)
    .eq("user_id", A.id)
    .select();
  assert(late.data.length === 0, "ballots are frozen after close");
  const twice = await A.c.rpc("close_round", { p_round: roundId, p_winner: g2.id });
  assert(twice.error, "cannot close twice");
  must(await A.c.rpc("unplay_game", { p_game: g1.id }), "unplay");
  console.log("\nALL CHECKS PASSED");
} finally {
  console.log("cleanup");
  for (const id of created.rounds) await A.c.from("rounds").delete().eq("id", id); // open-only policy; closed rows stay
  for (const id of created.games) {
    await A.c.from("games").delete().eq("id", id);
    await B.c.from("games").delete().eq("id", id);
  }
  const left = await A.c.from("games").select("id").in("id", created.games);
  console.log(
    "  games left:",
    left.data?.length ?? "?",
    "(closed test round stays; its games were deleted → cascades round_games)",
  );
}
