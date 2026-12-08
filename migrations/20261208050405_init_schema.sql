-- what2play: a friends-only pool of nominated games and voting rounds.
--
-- Access model: sign-up is invite-only (amplify.jsonc emailAndPassword.disableSignUp),
-- so every `authenticated` caller is a member of the group. Members see each
-- other's nominations, rounds and (once a round closes, or when it isn't secret)
-- ballots. Only the nominator edits a game; only functions change round state.

create schema private;
grant usage on schema private to authenticated;

-- updated_at is set by the database, never by the client.
create function private.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

------------------------------------------------------------------------------
-- profiles: one row per member, written by the app at first sign-in.
------------------------------------------------------------------------------
create table public.profiles (
  id           text primary key references auth."user"(id) on delete cascade,
  display_name text not null check (length(display_name) between 1 and 40),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
alter table public.profiles enable row level security;
create trigger profiles_updated before update on public.profiles
  for each row execute function private.set_updated_at();

-- Members see each other's names (authenticated == invited member, see header).
create policy "profiles_select_members" on public.profiles for select
  to authenticated using (true);
create policy "profiles_insert_own" on public.profiles for insert
  to authenticated with check ((select auth.uid()) = id);
create policy "profiles_update_own" on public.profiles for update
  to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
grant select, insert, update on public.profiles to authenticated;

------------------------------------------------------------------------------
-- games: the nomination pool. Steam fields are a cached snapshot.
------------------------------------------------------------------------------
create table public.games (
  id                uuid primary key default gen_random_uuid(),
  steam_appid       integer unique,
  title             text not null check (length(title) between 1 and 200),
  short_description text not null default '' check (length(short_description) <= 2000),
  header_image      text,
  store_url         text,
  price_cents       integer check (price_cents is null or price_cents >= 0),
  price_currency    text,
  is_free           boolean not null default false,
  discount_pct      integer not null default 0 check (discount_pct between 0 and 100),
  categories        text[] not null default '{}',
  genres            text[] not null default '{}',
  coop              boolean not null default false,
  online_coop       boolean not null default false,
  max_players       integer not null check (max_players >= 4),   -- house rule: 4+ players
  note              text not null default '' check (length(note) <= 500),
  nominated_by      text not null default auth.uid() references auth."user"(id) on delete cascade,
  played_at         timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index games_nominated_by_idx on public.games (nominated_by);
create index games_played_at_idx on public.games (played_at);
alter table public.games enable row level security;
create trigger games_updated before update on public.games
  for each row execute function private.set_updated_at();

create policy "games_select_members" on public.games for select
  to authenticated using (true);
create policy "games_insert_own" on public.games for insert
  to authenticated with check ((select auth.uid()) = nominated_by);
create policy "games_update_own" on public.games for update
  to authenticated using ((select auth.uid()) = nominated_by)
  with check ((select auth.uid()) = nominated_by);
create policy "games_delete_own" on public.games for delete
  to authenticated using ((select auth.uid()) = nominated_by);
grant select, delete on public.games to authenticated;
-- played_at is set only by close_round(); the key is generated.
grant insert (steam_appid, title, short_description, header_image, store_url, price_cents,
              price_currency, is_free, discount_pct, categories, genres, coop, online_coop,
              max_players, note, nominated_by)
  on public.games to authenticated;
grant update (steam_appid, title, short_description, header_image, store_url, price_cents,
              price_currency, is_free, discount_pct, categories, genres, coop, online_coop,
              max_players, note)
  on public.games to authenticated;

------------------------------------------------------------------------------
-- rounds: one vote over a snapshot of games. method decides the ballot shape.
------------------------------------------------------------------------------
create table public.rounds (
  id             uuid primary key default gen_random_uuid(),
  title          text not null check (length(title) between 1 and 80),
  method         text not null check (method in ('approval', 'ranked', 'points')),
  status         text not null default 'open' check (status in ('open', 'closed')),
  secret         boolean not null default true,   -- ballots hidden until closed
  created_by     text not null default auth.uid() references auth."user"(id) on delete cascade,
  winner_game_id uuid references public.games(id) on delete set null,
  created_at     timestamptz not null default now(),
  closed_at      timestamptz,
  updated_at     timestamptz not null default now(),
  check ((status = 'closed') = (closed_at is not null))
);
create index rounds_created_by_idx on public.rounds (created_by);
create index rounds_status_idx on public.rounds (status, created_at desc);
create index rounds_winner_idx on public.rounds (winner_game_id);
alter table public.rounds enable row level security;
create trigger rounds_updated before update on public.rounds
  for each row execute function private.set_updated_at();

create policy "rounds_select_members" on public.rounds for select
  to authenticated using (true);
create policy "rounds_insert_own" on public.rounds for insert
  to authenticated with check ((select auth.uid()) = created_by and status = 'open');
create policy "rounds_delete_own_open" on public.rounds for delete
  to authenticated using ((select auth.uid()) = created_by and status = 'open');
grant select, delete on public.rounds to authenticated;
grant insert (title, method, secret, created_by) on public.rounds to authenticated;

create table public.round_games (
  round_id uuid not null references public.rounds(id) on delete cascade,
  game_id  uuid not null references public.games(id) on delete cascade,
  primary key (round_id, game_id)
);
create index round_games_game_idx on public.round_games (game_id);
alter table public.round_games enable row level security;

create policy "round_games_select_members" on public.round_games for select
  to authenticated using (true);
create policy "round_games_insert_creator" on public.round_games for insert
  to authenticated with check (exists (
    select 1 from public.rounds r
    where r.id = round_id and r.created_by = (select auth.uid()) and r.status = 'open'));
grant select, insert on public.round_games to authenticated;

------------------------------------------------------------------------------
-- ballots: one per member per round. payload shape depends on rounds.method:
--   approval: {"approved": [game_id, ...]}
--   ranked:   {"ranking":  [game_id, ...]}   (first = favourite)
--   points:   {"points":   {game_id: n, ...}} (non-negative ints, sum <= 10)
------------------------------------------------------------------------------
create table public.ballots (
  round_id   uuid not null references public.rounds(id) on delete cascade,
  user_id    text not null default auth.uid() references auth."user"(id) on delete cascade,
  payload    jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (round_id, user_id)
);
create index ballots_user_idx on public.ballots (user_id);
alter table public.ballots enable row level security;
create trigger ballots_updated before update on public.ballots
  for each row execute function private.set_updated_at();

create function private.validate_ballot() returns trigger
language plpgsql set search_path = '' as $$
declare
  v_method text;
  v_status text;
  v_ids    uuid[];
  v_total  integer := 0;
  v_key    text;
  v_val    jsonb;
begin
  select method, status into v_method, v_status from public.rounds where id = new.round_id;
  if v_method is null then raise exception 'no such round'; end if;
  if v_status <> 'open' then raise exception 'round is closed'; end if;

  if v_method = 'approval' then
    if jsonb_typeof(new.payload->'approved') is distinct from 'array' then
      raise exception 'approval ballot needs an "approved" array';
    end if;
    select array_agg(x::uuid) into v_ids from jsonb_array_elements_text(new.payload->'approved') x;
  elsif v_method = 'ranked' then
    if jsonb_typeof(new.payload->'ranking') is distinct from 'array' then
      raise exception 'ranked ballot needs a "ranking" array';
    end if;
    select array_agg(x::uuid) into v_ids from jsonb_array_elements_text(new.payload->'ranking') x;
  elsif v_method = 'points' then
    if jsonb_typeof(new.payload->'points') is distinct from 'object' then
      raise exception 'points ballot needs a "points" object';
    end if;
    for v_key, v_val in select * from jsonb_each(new.payload->'points') loop
      if jsonb_typeof(v_val) <> 'number'
         or (v_val::text)::numeric <> floor((v_val::text)::numeric)
         or (v_val::text)::numeric < 0 then
        raise exception 'points must be non-negative whole numbers';
      end if;
      v_total := v_total + (v_val::text)::integer;
    end loop;
    if v_total > 10 then raise exception 'at most 10 points per ballot'; end if;
    select array_agg(k::uuid) into v_ids from jsonb_object_keys(new.payload->'points') k;
  else
    raise exception 'unknown voting method %', v_method;
  end if;

  v_ids := coalesce(v_ids, '{}');
  if (select count(distinct x) from unnest(v_ids) x) <> cardinality(v_ids) then
    raise exception 'a game appears twice on the ballot';
  end if;
  if (select count(*) from public.round_games rg
      where rg.round_id = new.round_id and rg.game_id = any(v_ids)) <> cardinality(v_ids) then
    raise exception 'ballot names a game that is not in this round';
  end if;
  return new;
end $$;
create trigger ballots_validate before insert or update on public.ballots
  for each row execute function private.validate_ballot();

-- Own ballot always; everyone's once the round is closed or was never secret.
create policy "ballots_select" on public.ballots for select to authenticated using (
  user_id = (select auth.uid())
  or exists (select 1 from public.rounds r
             where r.id = round_id and (r.status = 'closed' or not r.secret))
);
create policy "ballots_insert_own_open" on public.ballots for insert to authenticated
  with check (user_id = (select auth.uid())
    and exists (select 1 from public.rounds r where r.id = round_id and r.status = 'open'));
create policy "ballots_update_own_open" on public.ballots for update to authenticated
  using (user_id = (select auth.uid())
    and exists (select 1 from public.rounds r where r.id = round_id and r.status = 'open'))
  with check (user_id = (select auth.uid())
    and exists (select 1 from public.rounds r where r.id = round_id and r.status = 'open'));
create policy "ballots_delete_own_open" on public.ballots for delete to authenticated
  using (user_id = (select auth.uid())
    and exists (select 1 from public.rounds r where r.id = round_id and r.status = 'open'));
-- Table-level insert+update: the SDK's upsert (ON CONFLICT DO UPDATE) touches every column,
-- and the policies + validate trigger keep user_id/round_id honest.
grant select, insert, update, delete on public.ballots to authenticated;

------------------------------------------------------------------------------
-- Functions the app calls (public schema => served at /rest/rpc).
------------------------------------------------------------------------------

-- Who has voted in a round, without their choices (for secret rounds).
create function public.round_voters(p_round uuid)
returns table (user_id text, updated_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select b.user_id, b.updated_at
  from public.ballots b
  where b.round_id = p_round and (select auth.uid()) is not null
  order by b.updated_at;
$$;

-- Start a round over a chosen set of unplayed games. Runs as the caller.
create function public.create_round(p_title text, p_method text, p_secret boolean, p_game_ids uuid[])
returns uuid
language plpgsql set search_path = '' as $$
declare
  v_round uuid;
begin
  if (select auth.uid()) is null then raise exception 'sign in first'; end if;
  if cardinality(coalesce(p_game_ids, '{}')) < 2 then raise exception 'a round needs at least 2 games'; end if;
  insert into public.rounds (title, method, secret, created_by)
  values (p_title, p_method, p_secret, (select auth.uid()))
  returning id into v_round;
  insert into public.round_games (round_id, game_id)
  select v_round, g.id from public.games g
  where g.id = any(p_game_ids) and g.played_at is null;
  if (select count(*) from public.round_games where round_id = v_round) <> cardinality(p_game_ids) then
    raise exception 'every game in a round must exist and be unplayed';
  end if;
  return v_round;
end $$;

-- Close a round with its winner and mark that game played. Any member may close.
create function public.close_round(p_round uuid, p_winner uuid)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_status text;
begin
  if (select auth.uid()) is null then raise exception 'sign in first'; end if;
  select status into v_status from public.rounds where id = p_round for update;
  if v_status is null then raise exception 'no such round'; end if;
  if v_status <> 'open' then raise exception 'round is already closed'; end if;
  if not exists (select 1 from public.round_games where round_id = p_round and game_id = p_winner) then
    raise exception 'winner is not in this round';
  end if;
  update public.rounds
     set status = 'closed', closed_at = now(), winner_game_id = p_winner
   where id = p_round;
  update public.games set played_at = now() where id = p_winner and played_at is null;
end $$;

-- Un-mark a game as played (e.g. the session fell through). Nominator or anyone? Anyone.
create function public.unplay_game(p_game uuid)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then raise exception 'sign in first'; end if;
  update public.games set played_at = null where id = p_game;
end $$;

revoke execute on all functions in schema public from public, anon;
grant execute on function
  public.round_voters(uuid),
  public.create_round(text, text, boolean, uuid[]),
  public.close_round(uuid, uuid),
  public.unplay_game(uuid)
to authenticated;
