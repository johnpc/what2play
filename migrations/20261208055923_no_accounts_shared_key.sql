-- No accounts. Access = one shared key (in the link John shares) + a member name chosen in the
-- browser. Tables are reachable only through SECURITY DEFINER functions that check the key, so
-- anon has no grant on any table. The key is NOT in this file: set it per environment with
--   aws amplifygen3 db query "insert into private.settings (name, value) values ('access_key', '<key>')" --env <env>
--
-- The first migration's account-based tables are empty everywhere (preview/production were never
-- used), so they are dropped and rebuilt around a `voter` name.

drop table if exists public.ballots cascade;
drop table if exists public.round_games cascade;
drop table if exists public.rounds cascade;
drop table if exists public.games cascade;
drop table if exists public.profiles cascade;
drop function if exists public.round_voters(uuid);
drop function if exists public.create_round(text, text, boolean, uuid[]);
drop function if exists public.close_round(uuid, uuid);
drop function if exists public.unplay_game(uuid);
drop function if exists private.validate_ballot();

------------------------------------------------------------------------------
-- settings + members (reference data)
------------------------------------------------------------------------------
create table private.settings (
  name  text primary key,
  value text not null
);

create function private.check_key(p_key text) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if p_key is null or p_key = '' or not exists (
    select 1 from private.settings s where s.name = 'access_key' and s.value = p_key
  ) then
    raise exception 'bad access key' using errcode = '28000';
  end if;
end $$;

create table public.members (
  name       text primary key check (length(name) between 1 and 40),
  sort_order integer not null
);
alter table public.members enable row level security;
insert into public.members (name, sort_order) values ('John', 1), ('Josh', 2), ('James', 3), ('Yeon', 4);

create function private.check_member(p_me text) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.members m where m.name = p_me) then
    raise exception 'unknown member %', p_me;
  end if;
end $$;

------------------------------------------------------------------------------
-- games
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
  max_players       integer not null check (max_players >= 4),   -- house rule
  note              text not null default '' check (length(note) <= 500),
  nominated_by      text not null references public.members(name),
  played_at         timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index games_played_at_idx on public.games (played_at);
create index games_nominated_by_idx on public.games (nominated_by);
alter table public.games enable row level security;
create trigger games_updated before update on public.games
  for each row execute function private.set_updated_at();

------------------------------------------------------------------------------
-- rounds / round_games / ballots
------------------------------------------------------------------------------
create table public.rounds (
  id             uuid primary key default gen_random_uuid(),
  title          text not null check (length(title) between 1 and 80),
  method         text not null check (method in ('approval', 'ranked', 'points')),
  status         text not null default 'open' check (status in ('open', 'closed')),
  secret         boolean not null default true,
  created_by     text not null references public.members(name),
  winner_game_id uuid references public.games(id) on delete set null,
  created_at     timestamptz not null default now(),
  closed_at      timestamptz,
  updated_at     timestamptz not null default now(),
  check ((status = 'closed') = (closed_at is not null))
);
create index rounds_status_idx on public.rounds (status, created_at desc);
create index rounds_winner_idx on public.rounds (winner_game_id);
create index rounds_created_by_idx on public.rounds (created_by);
alter table public.rounds enable row level security;
create trigger rounds_updated before update on public.rounds
  for each row execute function private.set_updated_at();

create table public.round_games (
  round_id uuid not null references public.rounds(id) on delete cascade,
  game_id  uuid not null references public.games(id) on delete cascade,
  primary key (round_id, game_id)
);
create index round_games_game_idx on public.round_games (game_id);
alter table public.round_games enable row level security;

create table public.ballots (
  round_id   uuid not null references public.rounds(id) on delete cascade,
  voter      text not null references public.members(name),
  payload    jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (round_id, voter)
);
create index ballots_voter_idx on public.ballots (voter);
alter table public.ballots enable row level security;
create trigger ballots_updated before update on public.ballots
  for each row execute function private.set_updated_at();

-- Shape check: approval {"approved":[ids]}, ranked {"ranking":[ids]}, points {"points":{id:n}} sum<=10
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

------------------------------------------------------------------------------
-- The API: every function checks the key; writers also name who they are.
------------------------------------------------------------------------------
create function public.list_members(p_key text)
returns setof public.members
language sql stable security definer set search_path = '' as $$
  select m.* from public.members m, private.check_key(p_key) order by m.sort_order;
$$;

create function public.list_games(p_key text)
returns setof public.games
language sql stable security definer set search_path = '' as $$
  select g.* from public.games g, private.check_key(p_key) order by g.created_at desc;
$$;

create function public.nominate_game(p_key text, p_me text, p_game jsonb)
returns public.games
language plpgsql security definer set search_path = '' as $$
declare
  g public.games;
begin
  perform private.check_key(p_key);
  perform private.check_member(p_me);
  insert into public.games (steam_appid, title, short_description, header_image, store_url, price_cents,
                            price_currency, is_free, discount_pct, categories, genres, coop, online_coop,
                            max_players, note, nominated_by)
  select (p_game->>'steam_appid')::integer,
         p_game->>'title',
         coalesce(p_game->>'short_description', ''),
         p_game->>'header_image',
         p_game->>'store_url',
         (p_game->>'price_cents')::integer,
         p_game->>'price_currency',
         coalesce((p_game->>'is_free')::boolean, false),
         coalesce((p_game->>'discount_pct')::integer, 0),
         coalesce((select array_agg(x) from jsonb_array_elements_text(coalesce(p_game->'categories', '[]'::jsonb)) x), '{}'),
         coalesce((select array_agg(x) from jsonb_array_elements_text(coalesce(p_game->'genres', '[]'::jsonb)) x), '{}'),
         coalesce((p_game->>'coop')::boolean, false),
         coalesce((p_game->>'online_coop')::boolean, false),
         (p_game->>'max_players')::integer,
         coalesce(p_game->>'note', ''),
         p_me
  returning * into g;
  return g;
end $$;

create function public.delete_game(p_key text, p_me text, p_game uuid)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.check_key(p_key);
  perform private.check_member(p_me);
  delete from public.games where id = p_game and nominated_by = p_me and played_at is null;
  if not found then raise exception 'only the nominator can remove an unplayed game'; end if;
end $$;

create function public.unplay_game(p_key text, p_game uuid)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.check_key(p_key);
  update public.games set played_at = null where id = p_game;
end $$;

create function public.list_rounds(p_key text)
returns setof public.rounds
language sql stable security definer set search_path = '' as $$
  select r.* from public.rounds r, private.check_key(p_key) order by r.created_at desc;
$$;

-- Everything one round page needs. Others' ballots only once closed or when the round isn't secret.
create function public.round_detail(p_key text, p_me text, p_round uuid)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  r public.rounds;
begin
  perform private.check_key(p_key);
  select * into r from public.rounds where id = p_round;
  if r.id is null then raise exception 'no such round'; end if;
  return jsonb_build_object(
    'round', to_jsonb(r),
    'game_ids', coalesce((select jsonb_agg(rg.game_id) from public.round_games rg where rg.round_id = p_round), '[]'::jsonb),
    'ballots', coalesce((select jsonb_agg(to_jsonb(b)) from public.ballots b
                         where b.round_id = p_round
                           and (b.voter = p_me or r.status = 'closed' or not r.secret)), '[]'::jsonb),
    'voters', coalesce((select jsonb_agg(jsonb_build_object('voter', b.voter, 'updated_at', b.updated_at) order by b.updated_at)
                        from public.ballots b where b.round_id = p_round), '[]'::jsonb)
  );
end $$;

create function public.create_round(p_key text, p_me text, p_title text, p_method text, p_secret boolean, p_game_ids uuid[])
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_round uuid;
begin
  perform private.check_key(p_key);
  perform private.check_member(p_me);
  if cardinality(coalesce(p_game_ids, '{}')) < 2 then raise exception 'a round needs at least 2 games'; end if;
  insert into public.rounds (title, method, secret, created_by)
  values (p_title, p_method, p_secret, p_me) returning id into v_round;
  insert into public.round_games (round_id, game_id)
  select v_round, g.id from public.games g where g.id = any(p_game_ids) and g.played_at is null;
  if (select count(*) from public.round_games where round_id = v_round) <> cardinality(p_game_ids) then
    raise exception 'every game in a round must exist and be unplayed';
  end if;
  return v_round;
end $$;

create function public.cast_ballot(p_key text, p_me text, p_round uuid, p_payload jsonb)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.check_key(p_key);
  perform private.check_member(p_me);
  insert into public.ballots (round_id, voter, payload) values (p_round, p_me, p_payload)
  on conflict (round_id, voter) do update set payload = excluded.payload;
end $$;

create function public.close_round(p_key text, p_round uuid, p_winner uuid)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_status text;
begin
  perform private.check_key(p_key);
  select status into v_status from public.rounds where id = p_round for update;
  if v_status is null then raise exception 'no such round'; end if;
  if v_status <> 'open' then raise exception 'round is already closed'; end if;
  if not exists (select 1 from public.round_games where round_id = p_round and game_id = p_winner) then
    raise exception 'winner is not in this round';
  end if;
  update public.rounds set status = 'closed', closed_at = now(), winner_game_id = p_winner where id = p_round;
  update public.games set played_at = now() where id = p_winner and played_at is null;
end $$;

create function public.delete_round(p_key text, p_me text, p_round uuid)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.check_key(p_key);
  delete from public.rounds where id = p_round and created_by = p_me and status = 'open';
  if not found then raise exception 'only the creator can delete an open round'; end if;
end $$;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function
  public.list_members(text),
  public.list_games(text),
  public.nominate_game(text, text, jsonb),
  public.delete_game(text, text, uuid),
  public.unplay_game(text, uuid),
  public.list_rounds(text),
  public.round_detail(text, text, uuid),
  public.create_round(text, text, text, text, boolean, uuid[]),
  public.cast_ballot(text, text, uuid, jsonb),
  public.close_round(text, uuid, uuid),
  public.delete_round(text, text, uuid)
to anon, authenticated;
