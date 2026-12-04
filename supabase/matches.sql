-- Run once in Supabase SQL Editor for the project configured in supabase-config.js.
-- Stores all competitions and seasons together; admins alone can create or edit records.

create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  season text not null check (char_length(season) between 4 and 20),
  competition text not null check (char_length(competition) between 1 and 100),
  opponent text not null check (char_length(opponent) between 1 and 120),
  home_away text not null check (home_away in ('H','A')),
  match_date date not null,
  kick_off time,
  venue text,
  status text not null default 'upcoming' check (status in ('upcoming','completed')),
  masters_goals integer check (masters_goals between 0 and 99),
  opponent_goals integer check (opponent_goals between 0 and 99),
  artwork_url text check (artwork_url is null or artwork_url ~* '^https://'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint completed_match_has_score check (status <> 'completed' or (masters_goals is not null and opponent_goals is not null))
);

create index if not exists matches_season_date_idx on public.matches (season, match_date desc);
create index if not exists matches_status_date_idx on public.matches (status, match_date asc);

alter table public.matches enable row level security;
grant select on public.matches to anon, authenticated;
grant insert, update, delete on public.matches to authenticated;

drop policy if exists "Public can read matches" on public.matches;
create policy "Public can read matches" on public.matches
  for select to anon, authenticated using (true);
drop policy if exists "Admins can insert matches" on public.matches;
create policy "Admins can insert matches" on public.matches
  for insert to authenticated with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
drop policy if exists "Admins can update matches" on public.matches;
create policy "Admins can update matches" on public.matches
  for update to authenticated using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
drop policy if exists "Admins can delete matches" on public.matches;
create policy "Admins can delete matches" on public.matches
  for delete to authenticated using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
