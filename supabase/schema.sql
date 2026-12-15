-- =============================================================
-- Christmas Party Dashboard — Supabase schema
-- Paste this whole file into Supabase > SQL Editor and click Run.
-- Safe to re-run (idempotent).
-- =============================================================

create extension if not exists pgcrypto;

-- ---------- Tables ----------

create table if not exists public.players (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  photo_url   text,
  photo_path  text,
  created_at  timestamptz not null default now()
);

create table if not exists public.games (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  description text,
  mode        text not null default 'solo' check (mode in ('solo', 'duo')),
  sort_order  int  not null default 0,
  bg_url      text,
  bg_path     text,
  bg_color    text,
  created_at  timestamptz not null default now()
);
alter table public.games add column if not exists description text;
alter table public.games add column if not exists bg_url text;
alter table public.games add column if not exists bg_path text;
alter table public.games add column if not exists bg_color text;

create table if not exists public.rounds (
  id          uuid primary key default gen_random_uuid(),
  game_id     uuid references public.games(id) on delete set null,
  game_name   text not null,
  mode        text not null default 'solo',
  reward      text,
  dare        text,
  created_at  timestamptz not null default now()
);

create table if not exists public.scores (
  id          uuid primary key default gen_random_uuid(),
  round_id    uuid not null references public.rounds(id) on delete cascade,
  player_id   uuid not null references public.players(id) on delete cascade,
  team        int  not null default 0,
  placement   int  not null,
  points      int  not null,
  created_at  timestamptz not null default now()
);
create index if not exists scores_player_idx on public.scores(player_id);
create index if not exists scores_round_idx  on public.scores(round_id);

create table if not exists public.rewards (
  id          uuid primary key default gen_random_uuid(),
  text        text not null,
  created_at  timestamptz not null default now()
);

create table if not exists public.dares (
  id          uuid primary key default gen_random_uuid(),
  text        text not null,
  created_at  timestamptz not null default now()
);

-- Single-row table holding the party phase (lobby / playing) and active game
create table if not exists public.party_state (
  id              int primary key default 1 check (id = 1),
  phase           text not null default 'lobby' check (phase in ('lobby', 'playing')),
  active_game_id  uuid references public.games(id) on delete set null,
  updated_at      timestamptz not null default now()
);
alter table public.party_state add column if not exists active_game_id uuid references public.games(id) on delete set null;
insert into public.party_state (id) values (1) on conflict (id) do nothing;

-- ---------- Seed data (only when empty) ----------

insert into public.games (name, mode, sort_order)
select v.name, v.mode, v.sort_order
from (values
  ('Game 1', 'solo', 1),
  ('Game 2', 'solo', 2),
  ('Game 3', 'duo',  3),
  ('Game 4', 'solo', 4),
  ('Game 5', 'duo',  5),
  ('Game 6', 'solo', 6)
) as v(name, mode, sort_order)
where not exists (select 1 from public.games);

insert into public.rewards (text)
select v.text from (values
  ('Pick the next song 🎶'),
  ('First pick from the dessert table 🍰'),
  ('Choose who goes first next round 👑'),
  ('A chocolate from the stash 🍫'),
  ('Wear the party crown until the next game 👑')
) as v(text)
where not exists (select 1 from public.rewards);

insert into public.dares (text)
select v.text from (values
  ('Sing the chorus of a Christmas song 🎤'),
  ('Do your best reindeer impression 🦌'),
  ('Wear the ugly sweater / Santa hat for one round 🎅'),
  ('Tell a cheesy Christmas joke 🤡'),
  ('Do 10 squats while everyone counts 🏋️'),
  ('Compliment every player in the room 💬')
) as v(text)
where not exists (select 1 from public.dares);

-- ---------- Row Level Security ----------
-- This is a private, single-party app using the public anon key, so anon
-- gets full access. Do not reuse this project for sensitive data.

do $$
declare t text;
begin
  foreach t in array array['players','games','rounds','scores','rewards','dares','party_state'] loop
    execute format('grant select, insert, update, delete on public.%I to anon, authenticated', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "party_all" on public.%I', t);
    execute format(
      'create policy "party_all" on public.%I for all to anon, authenticated using (true) with check (true)', t);
  end loop;
end $$;

-- ---------- Realtime (so the TV and the check-in phone stay in sync) ----------

do $$
declare t text;
begin
  foreach t in array array['players','games','rounds','scores','rewards','dares','party_state'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- ---------- Storage buckets for player photos & game backgrounds ----------

insert into storage.buckets (id, name, public)
values
  ('player-photos', 'player-photos', true),
  ('game-backgrounds', 'game-backgrounds', true)
on conflict (id) do update set public = true;

drop policy if exists "party_photos_select" on storage.objects;
drop policy if exists "party_photos_insert" on storage.objects;
drop policy if exists "party_photos_update" on storage.objects;
drop policy if exists "party_photos_delete" on storage.objects;

create policy "party_photos_select" on storage.objects
  for select to anon, authenticated using (bucket_id in ('player-photos', 'game-backgrounds'));
create policy "party_photos_insert" on storage.objects
  for insert to anon, authenticated with check (bucket_id in ('player-photos', 'game-backgrounds'));
create policy "party_photos_update" on storage.objects
  for update to anon, authenticated
  using (bucket_id in ('player-photos', 'game-backgrounds'))
  with check (bucket_id in ('player-photos', 'game-backgrounds'));
create policy "party_photos_delete" on storage.objects
  for delete to anon, authenticated using (bucket_id in ('player-photos', 'game-backgrounds'));
