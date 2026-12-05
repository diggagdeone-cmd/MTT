-- Matches schema updates for Supabase. Safe to rerun; preserves existing fixture/result rows.
create table if not exists public.matches (
 id uuid primary key default gen_random_uuid(), season text not null check(char_length(season) between 4 and 20),
 competition_type text not null default 'league' check(competition_type in('league','cup','friendly')),
 competition text not null check(char_length(competition) between 1 and 100), opponent text not null check(char_length(opponent) between 1 and 120),
 home_away text not null check(home_away in('H','A')), match_date date not null, kick_off time, venue text,
 status text not null default 'upcoming' check(status in('upcoming','completed')),
 masters_goals integer check(masters_goals between 0 and 99), opponent_goals integer check(opponent_goals between 0 and 99),
 artwork_url text check(artwork_url is null or artwork_url ~* '^https://'), cup_tie_id uuid, leg_number smallint, legs_count smallint,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 constraint completed_match_has_score check(status <> 'completed' or (masters_goals is not null and opponent_goals is not null)),
 constraint cup_leg_metadata_valid check((cup_tie_id is null and leg_number is null and legs_count is null) or (competition_type='cup' and cup_tie_id is not null and leg_number between 1 and legs_count and legs_count in(1,2)))
);
-- Existing installs: add columns without dropping schedule data.
alter table public.matches add column if not exists competition_type text not null default 'league';
alter table public.matches add column if not exists kick_off time;
alter table public.matches add column if not exists artwork_url text;
alter table public.matches add column if not exists cup_tie_id uuid;
alter table public.matches add column if not exists leg_number smallint;
alter table public.matches add column if not exists legs_count smallint;
update public.matches set competition_type=case when competition ~* '(cup|knock.?out|tournament)' then 'cup' when competition ~* '(friendly|exhibition)' then 'friendly' else coalesce(nullif(competition_type,''),'league') end;
alter table public.matches drop constraint if exists matches_competition_type_check;
alter table public.matches add constraint matches_competition_type_check check(competition_type in('league','cup','friendly'));
alter table public.matches drop constraint if exists cup_leg_metadata_valid;
alter table public.matches add constraint cup_leg_metadata_valid check((cup_tie_id is null and leg_number is null and legs_count is null) or (competition_type='cup' and cup_tie_id is not null and leg_number between 1 and legs_count and legs_count in(1,2)));
alter table public.matches drop constraint if exists completed_match_has_score;
alter table public.matches add constraint completed_match_has_score check(status <> 'completed' or (masters_goals is not null and opponent_goals is not null));
create index if not exists matches_season_date_idx on public.matches(season,match_date asc);
create index if not exists matches_status_date_idx on public.matches(status,match_date asc);
create index if not exists matches_type_season_date_idx on public.matches(competition_type,season,match_date asc);
create index if not exists matches_cup_tie_leg_idx on public.matches(cup_tie_id,leg_number) where cup_tie_id is not null;

create or replace function public.enforce_match_result_after_kickoff() returns trigger language plpgsql set search_path=public,pg_temp as $$
declare scheduled_at timestamptz;
begin
 if new.status='completed' then
  if new.masters_goals is null or new.opponent_goals is null then raise exception 'Enter both scores before saving a completed result.'; end if;
  scheduled_at := (new.match_date+coalesce(new.kick_off,time '23:59:59')) at time zone 'Africa/Blantyre';
  if statement_timestamp()<scheduled_at then raise exception 'The result can only be entered after scheduled kickoff in Malawi time.'; end if;
 end if;
 new.updated_at:=now(); return new;
end; $$;
drop trigger if exists matches_result_after_kickoff on public.matches;
create trigger matches_result_after_kickoff before insert or update of status,match_date,kick_off,masters_goals,opponent_goals on public.matches for each row execute function public.enforce_match_result_after_kickoff();

alter table public.matches enable row level security;
grant select on public.matches to anon,authenticated;
grant insert,update,delete on public.matches to authenticated;
drop policy if exists "Public can read matches" on public.matches;
create policy "Public can read matches" on public.matches for select to anon,authenticated using(true);
drop policy if exists "Admins can insert matches" on public.matches;
create policy "Admins can insert matches" on public.matches for insert to authenticated with check((auth.jwt()->'app_metadata'->>'role')='admin');
drop policy if exists "Admins can update matches" on public.matches;
create policy "Admins can update matches" on public.matches for update to authenticated using((auth.jwt()->'app_metadata'->>'role')='admin') with check((auth.jwt()->'app_metadata'->>'role')='admin');
drop policy if exists "Admins can delete matches" on public.matches;
create policy "Admins can delete matches" on public.matches for delete to authenticated using((auth.jwt()->'app_metadata'->>'role')='admin');
