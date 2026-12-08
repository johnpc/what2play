# what2play — charter

A four-friend app (John, Josh, James, Yeon) for nominating video games and voting on what to play
next. Built to try **AWS Amplify Gen 3**: managed Postgres 17 + Better Auth + PostgREST data API,
defined by SQL migrations and `amplify.jsonc`, driven by `aws amplifygen3` (in the AWS CLI).

Live: https://what2play.jpc.io (production). Preview: see `aws amplifygen3 env get -e preview`.

## How we work

- John owns the **what** (product). You own every **how** (architecture, quality, testing). Don't
  ask him technical questions; make the call and note it under Decisions.
- Vertical slices: UI + hook + API + migration + tests land together. `npm run quality` must be
  green before a commit (husky runs lint-staged, typecheck, tests on every commit).
- Conventional commits (`feat:`, `fix:`, `chore:`…).
- The Amplify Gen 3 skill is installed at `~/.claude/skills/aws-amplify` — follow it for every
  CLI step. Never use Gen 2 commands (`ampx`, `defineBackend`).

## Stack

- Next.js 16 (App Router, `src/`), React 19, TypeScript strict, Tailwind v4, react-query.
- Backend: `migrations/*.sql` (schema + grants + RLS + functions), `amplify.jsonc` `backend.auth`.
- Client: `src/lib/backend.ts` → `createClient<Database>(url, key, { auth: { sessionStore: 'cookie' } })`.
  The cookie store lets route handlers verify the caller via `createServerAuth` (`src/lib/serverAuth.ts`).
- Steam Store API is proxied by `src/app/api/steam/*` (public API, but browser CORS blocks it).
  Those routes require a signed-in session.

## Code organization

```
src/app/            routes only (thin; render a feature component inside <RequireAuth>)
src/features/<x>/   xApi.ts (data access, react-query keys) · useX.ts (hooks, all logic) ·
                    X.tsx (render only) · pure helpers + colocated *.test.ts
src/lib/            backend client, Database types, Steam parsing, server auth
src/components/     Nav, LoadState (loading/error/empty/ready), RequireAuth, Toast
```

Rules: no `any`; hooks hold logic, components render; every data screen uses `LoadState`;
writes are optimistic with rollback (react-query `onMutate`/`onError`), failures surface via the
MutationCache toast; reconcile by polling (`refetchInterval`), there is no realtime.

## Backend rules (Amplify Gen 3)

- Schema changes = **new** migration (`aws amplifygen3 local migration create --description "..."`).
  Never edit an applied one. Every new table ships with grants, `enable row level security`, and
  one policy per operation in the same file.
- `authenticated` == a member: sign-up is disabled (`emailAndPassword.disableSignUp`), accounts are
  created with `npm run invite -- <email>`. That is why `select ... using (true)` on shared tables
  is acceptable here; revisit if sign-up is ever re-enabled.
- Only functions change round state (`create_round`, `close_round`, `unplay_game`); `played_at` is
  not client-writable (column grants). Ballot shape is validated by trigger `private.validate_ballot`.
- Local loop: `npm run local` (Finch) → write migration → `aws amplifygen3 local migration apply`
  (if the stack is already up) → `node scripts/check-flow.mjs` with two local users → deploy preview.
- `local reset` cannot replay this migration (it creates schema `private`); use
  `aws amplifygen3 local destroy --yes && npm run local`.
- DNS: jpc.io is served by **Cloudflare**, not the stale Route 53 zone in the personal account. The
  domain was added with `--dns-type manual`; its three records (ACM CNAME, `_amplify-challenge` TXT,
  `what2play` CNAME → `what2play.amplify.app`) live in CF zone `40035c6af46b0d10bafb6d7ae37de567` and
  must stay **DNS-only** (grey cloud). Token: `CLOUDFLARE_API_TOKEN` in ~/.zshrc.
- Deploy: `npm run deploy:preview`, check it, then `npm run deploy:prod`. Production schema is
  hard to undo; a web rollback does not roll back the database.

## Voting methods (features/rounds)

- `approval` {approved:[ids]}, `ranked` {ranking:[ids]}, `points` {points:{id:n}} with a 10-point
  budget. `tally.ts` is pure: approval, points, Borda, instant-runoff (Borda tiebreak), Condorcet.
- A ranked round's headline is IRV; the results panel also shows Borda + Condorcet so the four of
  you can compare methods on the same ballots. Secret rounds hide ballots until closed (RLS).

## Definition of done

1. `npm run quality` green. 2. Unit tests for any pure logic. 3. Migration tested locally with
   `scripts/check-flow.mjs` if the schema changed. 4. Preview deployed and clicked through.
2. Production deploy + README updated.

## Decisions

- 2026-12-07 Amplify Gen 3 over Gen 2: John wanted to try it; SQL + RLS fits a tiny trusted group.
- 2026-12-07 Next.js over Vite SPA: needed server code for the Steam proxy; Next is Gen 3's
  first-class adapter.
- 2026-12-07 Invite-only (no sign-up) instead of an allow-list table.
- 2026-12-07 House rule enforced in the DB: `max_players >= 4`. Co-op is a badge, not a gate.
- 2026-12-07 Any member may close a round (friends, not a committee).
