-- =============================================================================
-- KMates — Dual-Mode Multiplayer Party & Board Game Platform
-- Complete Supabase PostgreSQL Schema, Username Auth Profiles, Online-Only
-- Leaderboard, Strict RLS Anti-Cheat & Realtime Setup
-- =============================================================================
-- Run this entire script inside the Supabase SQL Editor.
-- Setup checklist in Supabase Dashboard:
--   1. Authentication -> Providers -> Email -> Enable Email provider
--      (Disable "Confirm email" if you ever run without SUPABASE_SERVICE_ROLE_KEY)
--   2. Authentication -> Providers -> Anonymous Sign-Ins -> Enable
-- =============================================================================

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. Core Room & Game State Tables
-- -----------------------------------------------------------------------------

create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (char_length(code) = 4 and code = upper(code)),
  host_user_id uuid not null,
  active_game_id text not null default 'mr-white',
  status text not null default 'lobby' check (status in ('lobby', 'playing', 'finished')),
  settings jsonb not null default '{"roundTimerSeconds": 60, "winCondition": "fixed_rounds", "roundCount": 3, "targetScore": 10, "bestOf": 1}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  user_id uuid not null,
  nickname text not null check (char_length(trim(nickname)) between 1 and 24),
  avatar text not null default 'fox',
  color text not null default '#F59E0B',
  is_host boolean not null default false,
  is_bot boolean not null default false,
  is_connected boolean not null default true,
  score integer not null default 0,
  seat_order integer not null default 0,
  joined_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  unique (room_id, user_id)
);

-- Public game state visible to everyone in the room (board, turn, clues, scores)
create table if not exists public.public_game_state (
  room_id uuid primary key references public.rooms(id) on delete cascade,
  game_id text not null,
  phase text not null default 'lobby',
  version integer not null default 1,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Strictly isolated per-player secret state (secret words, hidden roles, Spymaster keycard)
-- RLS guarantees a client can ONLY read rows where user_id = auth.uid().
create table if not exists public.private_player_states (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  player_id uuid not null references public.players(id) on delete cascade,
  user_id uuid not null,
  game_id text not null,
  version integer not null default 1,
  secret_state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  unique (room_id, player_id)
);

-- Server-only authoritative secrets (full keycard, civilian word, fake artist identity).
-- RLS is enabled with ZERO client policies so NO browser/anon/authenticated client can ever read it.
create table if not exists public.game_server_secrets (
  room_id uuid primary key references public.rooms(id) on delete cascade,
  game_id text not null,
  version integer not null default 1,
  secrets jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 2. Registered Player Accounts & Online-Only Competitive Leaderboard Tables
-- -----------------------------------------------------------------------------

-- Username-only registered accounts (mapped internally to <username>@kmates.local)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null check (username ~ '^[a-z0-9_]{3,20}$'),
  display_name text not null check (char_length(trim(display_name)) between 1 and 24),
  avatar_id text not null default 'fox',
  accent_color text not null default '#F59E0B',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_profiles_username_lower
  on public.profiles (lower(username));

-- Per-game online competitive stats. Strictly server-written via RPC only.
create table if not exists public.player_stats (
  user_id uuid not null references public.profiles(id) on delete cascade,
  game_id text not null,
  trophies integer not null default 0 check (trophies >= 0),
  wins integer not null default 0 check (wins >= 0),
  matches_played integer not null default 0 check (matches_played >= 0),
  current_streak integer not null default 0 check (current_streak >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, game_id)
);

-- Immutable server-verified online match payout log (guarantees idempotency & powers Recent Opponents)
create table if not exists public.online_match_records (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  match_version integer not null,
  game_id text not null,
  human_count integer not null check (human_count >= 2),
  participant_user_ids uuid[] not null,
  winner_user_ids uuid[] not null,
  trophy_deltas jsonb not null default '{}'::jsonb,
  played_at timestamptz not null default now(),
  unique (room_id, match_version)
);

-- -----------------------------------------------------------------------------
-- 3. Indexes
-- -----------------------------------------------------------------------------

create index if not exists idx_rooms_code on public.rooms (code);
create index if not exists idx_players_room_id on public.players (room_id, seat_order);
create index if not exists idx_players_user_id on public.players (user_id);
create index if not exists idx_private_states_room_user on public.private_player_states (room_id, user_id);
create index if not exists idx_player_stats_game_trophies on public.player_stats (game_id, trophies desc, wins desc);
create index if not exists idx_player_stats_user on public.player_stats (user_id);
create index if not exists idx_online_match_records_participants on public.online_match_records using gin (participant_user_ids);
create index if not exists idx_online_match_records_played_at on public.online_match_records (played_at desc);

-- -----------------------------------------------------------------------------
-- 4. Updated-At & Username-Immutability Triggers
-- -----------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.guard_profile_username_immutable()
returns trigger
language plpgsql
as $$
begin
  if new.username <> old.username then
    raise exception 'Username cannot be changed once registered.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_rooms_updated_at on public.rooms;
create trigger trg_rooms_updated_at
  before update on public.rooms
  for each row execute function public.set_updated_at();

drop trigger if exists trg_public_game_state_updated_at on public.public_game_state;
create trigger trg_public_game_state_updated_at
  before update on public.public_game_state
  for each row execute function public.set_updated_at();

drop trigger if exists trg_private_player_states_updated_at on public.private_player_states;
create trigger trg_private_player_states_updated_at
  before update on public.private_player_states
  for each row execute function public.set_updated_at();

drop trigger if exists trg_game_server_secrets_updated_at on public.game_server_secrets;
create trigger trg_game_server_secrets_updated_at
  before update on public.game_server_secrets
  for each row execute function public.set_updated_at();

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_profiles_username_immutable on public.profiles;
create trigger trg_profiles_username_immutable
  before update on public.profiles
  for each row execute function public.guard_profile_username_immutable();

drop trigger if exists trg_player_stats_updated_at on public.player_stats;
create trigger trg_player_stats_updated_at
  before update on public.player_stats
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 5. Security Helper Functions & Authoritative RPCs
-- -----------------------------------------------------------------------------

-- Non-recursive membership check used by RLS policies
create or replace function public.is_room_member(p_room_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.players
    where room_id = p_room_id
      and user_id = auth.uid()
  );
$$;

-- Automatic Host Handoff RPC
create or replace function public.claim_host_if_vacant(
  p_room_id uuid,
  p_present_user_ids uuid[]
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_current_host uuid;
  v_next_host_user_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  if not public.is_room_member(p_room_id) then
    raise exception 'Not a member of this room';
  end if;

  select host_user_id
    into v_current_host
  from public.rooms
  where id = p_room_id
  for update;

  if v_current_host is null then
    return null;
  end if;

  if v_current_host = any(p_present_user_ids) then
    return v_current_host;
  end if;

  select user_id
    into v_next_host_user_id
  from public.players
  where room_id = p_room_id
    and is_bot = false
    and user_id = any(p_present_user_ids)
  order by seat_order asc, joined_at asc
  limit 1;

  if v_next_host_user_id is null then
    return v_current_host;
  end if;

  update public.rooms
    set host_user_id = v_next_host_user_id
  where id = p_room_id;

  update public.players
    set is_host = (user_id = v_next_host_user_id)
  where room_id = p_room_id;

  return v_next_host_user_id;
end;
$$;

-- Server-Verified Online Match Trophy Payout RPC (Anti-Cheat Protected)
-- Invoked ONLY by trusted server handlers when an official online room reaches status = 'finished'.
-- Rules enforced directly in Postgres:
--   1. Room MUST exist with status = 'finished'.
--   2. At least 2 non-bot human players MUST have played (no solo/bot/local farming).
--   3. Idempotent via unique (room_id, match_version) on online_match_records.
--   4. Only registered users (present in public.profiles) receive player_stats updates.
--   5. Placement-weighted points scaled by lobby size (+25 1st, +10 2nd, +4 3rd in 5+, -10 last).
create or replace function public.record_online_match_results(
  p_room_id uuid,
  p_match_version integer,
  p_game_id text,
  p_winner_user_ids uuid[],
  p_ranked_user_ids uuid[]
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room record;
  v_human_user_ids uuid[];
  v_human_count integer;
  v_lobby_scale numeric;
  v_deltas jsonb := '{}'::jsonb;
  v_uid uuid;
  v_idx integer;
  v_total_ranked integer;
  v_is_winner boolean;
  v_raw_delta integer;
  v_has_profile boolean;
  v_inserted_id uuid;
begin
  select id, status, active_game_id
    into v_room
  from public.rooms
  where id = p_room_id
  for update;

  if v_room.id is null or v_room.status <> 'finished' then
    return '{}'::jsonb;
  end if;

  -- Gather distinct non-bot human participants in this official online room
  select array_agg(distinct user_id)
    into v_human_user_ids
  from public.players
  where room_id = p_room_id
    and is_bot = false;

  v_human_count := coalesce(array_length(v_human_user_ids, 1), 0);

  -- Strict Online-Only Anti-Farm Check: require at least 2 human players
  if v_human_count < 2 then
    return '{}'::jsonb;
  end if;

  -- Check if this exact match version was already credited
  select trophy_deltas
    into v_deltas
  from public.online_match_records
  where room_id = p_room_id
    and match_version = p_match_version;

  if found then
    return coalesce(v_deltas, '{}'::jsonb);
  end if;

  v_deltas := '{}'::jsonb;
  v_total_ranked := coalesce(array_length(p_ranked_user_ids, 1), 0);
  if v_total_ranked = 0 then
    p_ranked_user_ids := v_human_user_ids;
    v_total_ranked := v_human_count;
  end if;

  -- Scale rewards smoothly for larger party lobbies (1.0x at 2p up to 2.0x at 12p)
  v_lobby_scale := 1.0 + least(greatest(v_human_count - 2, 0), 10) * 0.1;

  for v_idx in 1..v_total_ranked loop
    v_uid := p_ranked_user_ids[v_idx];

    -- Ignore bots or non-participants
    if not (v_uid = any(v_human_user_ids)) then
      continue;
    end if;

    -- Only registered accounts (rows in public.profiles) earn trophies & appear on leaderboard
    select exists (select 1 from public.profiles where id = v_uid)
      into v_has_profile;

    if not v_has_profile then
      continue;
    end if;

    v_is_winner := v_uid = any(coalesce(p_winner_user_ids, array[]::uuid[]));

    if v_is_winner then
      v_raw_delta := round(25 * v_lobby_scale)::integer;
    elsif v_idx = v_total_ranked then
      v_raw_delta := -10;
    elsif v_idx = 2 and v_human_count >= 3 then
      v_raw_delta := round(10 * v_lobby_scale)::integer;
    elsif v_idx = 3 and v_human_count >= 5 then
      v_raw_delta := round(4 * v_lobby_scale)::integer;
    else
      v_raw_delta := 0;
    end if;

    insert into public.player_stats (
      user_id,
      game_id,
      trophies,
      wins,
      matches_played,
      current_streak
    )
    values (
      v_uid,
      coalesce(nullif(trim(p_game_id), ''), v_room.active_game_id),
      greatest(0, v_raw_delta),
      case when v_is_winner then 1 else 0 end,
      1,
      case when v_is_winner then 1 else 0 end
    )
    on conflict (user_id, game_id) do update
      set trophies = greatest(0, public.player_stats.trophies + v_raw_delta),
          wins = public.player_stats.wins + (case when v_is_winner then 1 else 0 end),
          matches_played = public.player_stats.matches_played + 1,
          current_streak = case
            when v_is_winner then public.player_stats.current_streak + 1
            else 0
          end,
          updated_at = now();

    v_deltas := jsonb_set(v_deltas, array[v_uid::text], to_jsonb(v_raw_delta), true);
  end loop;

  insert into public.online_match_records (
    room_id,
    match_version,
    game_id,
    human_count,
    participant_user_ids,
    winner_user_ids,
    trophy_deltas
  )
  values (
    p_room_id,
    p_match_version,
    coalesce(nullif(trim(p_game_id), ''), v_room.active_game_id),
    v_human_count,
    v_human_user_ids,
    coalesce(p_winner_user_ids, array[]::uuid[]),
    v_deltas
  )
  on conflict (room_id, match_version) do nothing
  returning id into v_inserted_id;

  return v_deltas;
end;
$$;

-- Optional maintenance helper to remove abandoned rooms older than N hours
create or replace function public.cleanup_stale_rooms(p_hours integer default 24)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_deleted integer;
begin
  delete from public.rooms
  where updated_at < now() - make_interval(hours => p_hours);
  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

-- -----------------------------------------------------------------------------
-- 6. Strict Row-Level Security (Anti-Cheat Isolation & Seamless Room Access)
-- -----------------------------------------------------------------------------

alter table public.rooms enable row level security;
alter table public.players enable row level security;
alter table public.public_game_state enable row level security;
alter table public.private_player_states enable row level security;
alter table public.game_server_secrets enable row level security;
alter table public.profiles enable row level security;
alter table public.player_stats enable row level security;
alter table public.online_match_records enable row level security;

-- ROOMS policies (allow immediate SELECT for both anon & authenticated so newly created
-- rooms never trigger false "Room Unavailable" during guest hydration)
drop policy if exists "rooms_select_authenticated" on public.rooms;
drop policy if exists "rooms_select_all" on public.rooms;
create policy "rooms_select_all"
  on public.rooms
  for select
  to anon, authenticated
  using (true);

drop policy if exists "rooms_insert_own" on public.rooms;
create policy "rooms_insert_own"
  on public.rooms
  for insert
  to authenticated
  with check (auth.uid() = host_user_id);

drop policy if exists "rooms_update_host_only" on public.rooms;
create policy "rooms_update_host_only"
  on public.rooms
  for update
  to authenticated
  using (auth.uid() = host_user_id)
  with check (auth.uid() = host_user_id);

drop policy if exists "rooms_delete_host_only" on public.rooms;
create policy "rooms_delete_host_only"
  on public.rooms
  for delete
  to authenticated
  using (auth.uid() = host_user_id);

-- PLAYERS policies
drop policy if exists "players_select_room_members" on public.players;
create policy "players_select_room_members"
  on public.players
  for select
  to authenticated
  using (
    public.is_room_member(room_id)
    or exists (
      select 1 from public.rooms r
      where r.id = room_id and r.host_user_id = auth.uid()
    )
  );

drop policy if exists "players_insert_self" on public.players;
create policy "players_insert_self"
  on public.players
  for insert
  to authenticated
  with check (
    (auth.uid() = user_id and is_bot = false)
    or (
      is_bot = true
      and exists (
        select 1 from public.rooms r
        where r.id = room_id and r.host_user_id = auth.uid()
      )
    )
  );

drop policy if exists "players_update_self" on public.players;
create policy "players_update_self"
  on public.players
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "players_delete_self_or_host" on public.players;
create policy "players_delete_self_or_host"
  on public.players
  for delete
  to authenticated
  using (
    auth.uid() = user_id
    or exists (
      select 1 from public.rooms r
      where r.id = room_id and r.host_user_id = auth.uid()
    )
  );

-- PUBLIC_GAME_STATE policies
drop policy if exists "public_game_state_select_members" on public.public_game_state;
create policy "public_game_state_select_members"
  on public.public_game_state
  for select
  to authenticated
  using (
    public.is_room_member(room_id)
    or exists (
      select 1 from public.rooms r
      where r.id = room_id and r.host_user_id = auth.uid()
    )
  );

drop policy if exists "public_game_state_insert_host" on public.public_game_state;
create policy "public_game_state_insert_host"
  on public.public_game_state
  for insert
  to authenticated
  with check (
    exists (
      select 1 from public.rooms r
      where r.id = room_id and r.host_user_id = auth.uid()
    )
  );

-- PRIVATE_PLAYER_STATES policies (STRICT ANTI-CHEAT)
-- A player can ONLY EVER read their own secret row (auth.uid() = user_id).
drop policy if exists "private_player_states_select_self_only" on public.private_player_states;
create policy "private_player_states_select_self_only"
  on public.private_player_states
  for select
  to authenticated
  using (auth.uid() = user_id and public.is_room_member(room_id));

-- GAME_SERVER_SECRETS: Intentionally ZERO client policies (service_role only).

-- PROFILES policies
-- Public leaderboard readable by anyone; users can only insert/update their own profile.
drop policy if exists "profiles_select_public" on public.profiles;
create policy "profiles_select_public"
  on public.profiles
  for select
  to anon, authenticated
  using (true);

drop policy if exists "profiles_insert_self" on public.profiles;
create policy "profiles_insert_self"
  on public.profiles
  for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "profiles_update_self" on public.profiles;
create policy "profiles_update_self"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- PLAYER_STATS policies (STRICT ANTI-CHEAT: Read-only for clients; ZERO client INSERT/UPDATE/DELETE!)
drop policy if exists "player_stats_select_public" on public.player_stats;
create policy "player_stats_select_public"
  on public.player_stats
  for select
  to anon, authenticated
  using (true);

-- ONLINE_MATCH_RECORDS policies (Read own recent matches only; ZERO client writes!)
drop policy if exists "online_match_records_select_participant" on public.online_match_records;
create policy "online_match_records_select_participant"
  on public.online_match_records
  for select
  to authenticated
  using (auth.uid() = any(participant_user_ids));

-- -----------------------------------------------------------------------------
-- 7. Grants & Realtime Publication
-- -----------------------------------------------------------------------------

grant usage on schema public to anon, authenticated;

grant select on public.rooms to anon;
grant select, insert, update, delete on public.rooms to authenticated;
grant select, insert, update, delete on public.players to authenticated;
grant select, insert on public.public_game_state to authenticated;
grant select on public.private_player_states to authenticated;

grant select on public.profiles to anon, authenticated;
grant insert, update on public.profiles to authenticated;

-- Explicitly grant SELECT ONLY on player_stats & online_match_records (NO INSERT/UPDATE/DELETE)
revoke insert, update, delete on public.player_stats from anon, authenticated;
grant select on public.player_stats to anon, authenticated;

revoke insert, update, delete on public.online_match_records from anon, authenticated;
grant select on public.online_match_records to authenticated;

grant execute on function public.claim_host_if_vacant(uuid, uuid[]) to authenticated;

-- Lock record_online_match_results strictly to service_role (zero direct client invocation!)
revoke all on function public.record_online_match_results(uuid, integer, text, uuid[], uuid[]) from public, anon, authenticated;
grant execute on function public.record_online_match_results(uuid, integer, text, uuid[], uuid[]) to service_role;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'rooms'
    ) then
      alter publication supabase_realtime add table public.rooms;
    end if;

    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'players'
    ) then
      alter publication supabase_realtime add table public.players;
    end if;

    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'public_game_state'
    ) then
      alter publication supabase_realtime add table public.public_game_state;
    end if;

    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'private_player_states'
    ) then
      alter publication supabase_realtime add table public.private_player_states;
    end if;
  end if;
end $$;
