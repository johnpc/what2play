<p align="center">
  <img src="assets/banner.png" alt="what2play — nominate games, vote, play" width="100%" />
</p>

# what2play

**Four friends, one question: what are we playing next?** Nominate anything that fits four or more
players (co-op gets bonus affection), then vote. Pick a different voting method each round and see
how they disagree.

Live at **https://what2play.jpc.io** · no accounts: John shares one link, you tap your name.

## What it does

- **Nominate** — search Steam, pick a game, and the card fills itself: art, blurb, price and
  discount, genres, co-op / online co-op flags. Add a one-line pitch. Not on Steam? Add it by hand.
- **House rule** — every nomination declares how many can play; the database refuses anything
  under four.
- **Rounds** — start a vote over the pool (or a subset). Choose the method:
  - _Approval_: tick everything you'd happily play.
  - _Ranked choice_: order the games; decided by instant-runoff, with Borda and Condorcet shown
    alongside so you can argue about it.
  - _10 points_: spend a budget however you like.
- **Secret or open ballots** — hide choices until the round closes, or watch the live tally.
- **Close & play** — the winner is marked played and drops out of the pool. History keeps every
  round and its ballots.

## Built on AWS Amplify Gen 3

This app exists to try the new Amplify (announced at re:Invent 2026):

| Piece         | What it is here                                                                                             |
| ------------- | ----------------------------------------------------------------------------------------------------------- |
| Hosting       | Next.js 16 via `npx @aws-amplifygen3/adapter-nextjs`, deployed with `aws amplifygen3 deploy`                |
| Database      | Managed PostgreSQL 17, schema in `migrations/*.sql`                                                         |
| Access        | No user accounts. One shared key (in the invite link) + a member name picked on the device                  |
| Data API      | PostgREST `rpc` only: the tables have no grants, every call goes through a SQL function that checks the key |
| Authorization | Nominator-only deletes, secret ballots until close, ballot shapes validated by a trigger                    |
| Server code   | Two Next.js route handlers proxy the Steam Store API (CORS); they check the same key                        |

No CDK, no CloudFormation, no IAM JSON. The whole backend is one SQL file and a JSON block.

## Develop

```bash
npm install
npm run local            # Finch/Docker: local Postgres + data API + `next dev` on :3000
# set the local access key once (and put ACCESS_KEY=local-dev-key in .env.local for the Steam proxy):
aws amplifygen3 local db query "insert into private.settings (name, value) values ('access_key', 'local-dev-key')"
# then open http://localhost:3000/?k=local-dev-key
npm run quality          # lint, format, typecheck, tests + coverage, build
```

Schema changes are new files under `migrations/` (`aws amplifygen3 local migration create
--description "..."`). `scripts/check-flow.mjs` exercises the whole flow as two members and a
stranger through the Data API, including every refusal.

## Deploy

```bash
npm run deploy:preview   # aws amplifygen3 deploy            → preview URL
npm run deploy:prod      # aws amplifygen3 deploy -e production → what2play.jpc.io
npm run set-key          # (re)generate the shared key for production and print the invite link
```

## Layout

```
migrations/             schema, grants, RLS, functions (the backend)
amplify.jsonc           build + auth settings
src/app/                routes + Steam proxy route handlers
src/features/{auth,games,rounds,steam,profile}/   api · hooks · components · pure logic + tests
src/lib/                backend client, Database types, Steam parsing, server auth
```
