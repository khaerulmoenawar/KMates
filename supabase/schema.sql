-- =============================================================================
-- KMates — Dual-Mode Multiplayer Party & Board Game Platform
-- Complete Supabase PostgreSQL Schema, Strict RLS Anti-Cheat & Realtime Setup
-- =============================================================================
-- Run this entire script inside the Supabase SQL Editor.
-- Also enable Anonymous Sign-Ins under:
--   Authentication -> Providers -> Anonymous Sign-Ins -> Enable
-- =============================================================================

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. Core Tables
-- -----------------------------------------------------------------------------

create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (char_length(code) = 4 and code = upper(code)),
  host_user_id uuid not null,
  active_game_id text not null default 'mr-white',
  status text not null default 'lobby' check (status in ('lobby', 'playing', 'finished')),
  settings jsonb not null default '{"roundTimerSeconds": 60, "liteModeHint": false}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  user_id uuid not null,
  nickname text not null check (char_length(trim(nickname)) between 1 and 24),
  avatar text not null default 'fox',
  color text not null default '#E5A93C',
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
-- 2. Indexes
-- -----------------------------------------------------------------------------

create index if not exists idx_rooms_code on public.rooms (code);
create index if not exists idx_players_room_id on public.players (room_id, seat_order);
create index if not exists idx_players_user_id on public.players (user_id);
create index if not exists idx_private_states_room_user on public.private_player_states (room_id, user_id);

-- -----------------------------------------------------------------------------
-- 3. Updated-At Triggers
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

-- -----------------------------------------------------------------------------
-- 4. Security Helper Functions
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

-- Automatic Host Handoff RPC:
-- When Realtime Presence detects the current host left, any remaining player in
-- the room calls this RPC with the list of currently present user IDs.
-- Postgres atomically promotes the earliest-joined present human player.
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

  -- If the current host is still present, keep them
  if v_current_host = any(p_present_user_ids) then
    return v_current_host;
  end if;

  -- Otherwise pick the earliest-joined present human player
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
-- 5. Strict Row-Level Security (Anti-Cheat Isolation)
-- -----------------------------------------------------------------------------

alter table public.rooms enable row level security;
alter table public.players enable row level security;
alter table public.public_game_state enable row level security;
alter table public.private_player_states enable row level security;
alter table public.game_server_secrets enable row level security;

-- ROOMS policies
drop policy if exists "rooms_select_authenticated" on public.rooms;
create policy "rooms_select_authenticated"
  on public.rooms
  for select
  to authenticated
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

-- PLAYERS policies
drop policy if exists "players_select_room_members" on public.players;
create policy "players_select_room_members"
  on public.players
  for select
  to authenticated
  using (public.is_room_member(room_id));

drop policy if exists "players_insert_self" on public.players;
create policy "players_insert_self"
  on public.players
  for insert
  to authenticated
  with check (auth.uid() = user_id and is_bot = false);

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
-- Readable ONLY by members of that room. Writable ONLY by server (service_role).
drop policy if exists "public_game_state_select_members" on public.public_game_state;
create policy "public_game_state_select_members"
  on public.public_game_state
  for select
  to authenticated
  using (public.is_room_member(room_id));

-- PRIVATE_PLAYER_STATES policies (STRICT ANTI-CHEAT)
-- A player can ONLY EVER read their own secret row (auth.uid() = user_id).
-- No client can insert/update/delete rows; all dealing happens server-side.
drop policy if exists "private_player_states_select_self_only" on public.private_player_states;
create policy "private_player_states_select_self_only"
  on public.private_player_states
  for select
  to authenticated
  using (auth.uid() = user_id and public.is_room_member(room_id));

-- GAME_SERVER_SECRETS: Intentionally ZERO client policies.
-- Only Supabase service_role (Next.js server route handlers) can read or write.

-- -----------------------------------------------------------------------------
-- 6. Grants & Realtime Publication
-- -----------------------------------------------------------------------------

grant usage on schema public to anon, authenticated;
grant select, insert, update on public.rooms to authenticated;
grant select, insert, update, delete on public.players to authenticated;
grant select on public.public_game_state to authenticated;
grant select on public.private_player_states to authenticated;
grant execute on function public.claim_host_if_vacant(uuid, uuid[]) to authenticated;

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
