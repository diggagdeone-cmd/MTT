-- Production match operations schema for Supabase.
-- Apply in the Supabase SQL editor after the existing schema.sql and matches.sql.
-- This migration preserves existing match rows.

create table if not exists public.season_books (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(trim(name)) between 4 and 20),
  start_date date not null,
  end_date date,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint season_dates_valid check (end_date is null or end_date >= start_date)
);
create unique index if not exists one_active_season_book on public.season_books ((active)) where active;

create table if not exists public.competitions (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.season_books(id) on delete restrict,
  name text not null check (char_length(trim(name)) between 1 and 100),
  kind text not null check (kind in ('cup','friendly')),
  format text,
  legs_count smallint not null default 1 check (legs_count in (1,2)),
  created_at timestamptz not null default now(),
  unique (season_id, kind, name)
);

create table if not exists public.fixture_archives (
  id uuid primary key default gen_random_uuid(),
  season text not null,
  archived_rows jsonb not null default '[]'::jsonb,
  removed_count integer not null default 0,
  inserted_count integer not null default 0,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.matches add column if not exists competition_id uuid references public.competitions(id) on delete restrict;
alter table public.matches add column if not exists stage text;
alter table public.matches add column if not exists status text not null default 'upcoming';
alter table public.matches drop constraint if exists matches_status_check;
alter table public.matches add constraint matches_status_check check (status in ('upcoming','completed','postponed'));
alter table public.matches drop constraint if exists completed_match_has_score;
alter table public.matches add constraint completed_match_has_score check (
  status <> 'completed' or (masters_goals is not null and opponent_goals is not null)
);
alter table public.matches add constraint match_stage_limit check (stage is null or char_length(stage) <= 80);
create index if not exists competitions_season_kind_idx on public.competitions(season_id,kind);
create index if not exists matches_competition_date_idx on public.matches(competition_id,match_date,kick_off);
create index if not exists matches_public_order_idx on public.matches(season,match_date,kick_off,status);
create index if not exists fixture_archives_season_created_idx on public.fixture_archives(season,created_at desc);

alter table public.season_books enable row level security;
alter table public.competitions enable row level security;
alter table public.fixture_archives enable row level security;
grant select on public.season_books to anon, authenticated;
grant select on public.competitions to anon, authenticated;
grant select, insert, update, delete on public.season_books, public.competitions, public.fixture_archives to authenticated;

drop policy if exists "Public read season books" on public.season_books;
create policy "Public read season books" on public.season_books for select to anon,authenticated using (active);
drop policy if exists "Admins manage season books" on public.season_books;
create policy "Admins manage season books" on public.season_books for all to authenticated using ((auth.jwt()->'app_metadata'->>'role')='admin') with check ((auth.jwt()->'app_metadata'->>'role')='admin');
drop policy if exists "Public read competitions" on public.competitions;
create policy "Public read competitions" on public.competitions for select to anon,authenticated using (true);
drop policy if exists "Admins manage competitions" on public.competitions;
create policy "Admins manage competitions" on public.competitions for all to authenticated using ((auth.jwt()->'app_metadata'->>'role')='admin') with check ((auth.jwt()->'app_metadata'->>'role')='admin');
drop policy if exists "Admins read fixture archives" on public.fixture_archives;
create policy "Admins read fixture archives" on public.fixture_archives for select to authenticated using ((auth.jwt()->'app_metadata'->>'role')='admin');
drop policy if exists "Admins insert fixture archives" on public.fixture_archives;
create policy "Admins insert fixture archives" on public.fixture_archives for insert to authenticated with check ((auth.jwt()->'app_metadata'->>'role')='admin');

create or replace function public.start_season_book(p_name text, p_start_date date, p_end_date date default null)
returns public.season_books language plpgsql security definer set search_path=public,pg_temp as $$
declare result public.season_books;
begin
  if (auth.jwt()->'app_metadata'->>'role') <> 'admin' then raise exception 'Administrator access is required.'; end if;
  if exists(select 1 from public.season_books where active) then raise exception 'End the active season before starting another.'; end if;
  insert into public.season_books(name,start_date,end_date,active) values(trim(p_name),p_start_date,p_end_date,true) returning * into result;
  return result;
end; $$;
revoke all on function public.start_season_book(text,date,date) from public,anon;
grant execute on function public.start_season_book(text,date,date) to authenticated;

create or replace function public.end_season_book(p_id uuid, p_end_date date)
returns public.season_books language plpgsql security definer set search_path=public,pg_temp as $$
declare result public.season_books;
begin
  if (auth.jwt()->'app_metadata'->>'role') <> 'admin' then raise exception 'Administrator access is required.'; end if;
  update public.season_books set active=false,end_date=p_end_date,updated_at=now() where id=p_id and active=true returning * into result;
  if result.id is null then raise exception 'No active season was found.'; end if;
  return result;
end; $$;
revoke all on function public.end_season_book(uuid,date) from public,anon;
grant execute on function public.end_season_book(uuid,date) to authenticated;

-- All fixture replacement steps run in one transaction. Any validation or insert error
-- rolls back the archive and deletion, leaving the previous schedule unchanged.
create or replace function public.replace_league_fixtures(p_season text, p_rows jsonb)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare archive_id uuid; removed integer; added integer; invalid_count integer;
begin
  if (auth.jwt()->'app_metadata'->>'role') <> 'admin' then raise exception 'Administrator access is required.'; end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) = 0 then raise exception 'The uploaded CSV must contain at least one match.'; end if;
  if not exists(select 1 from public.season_books where name=p_season and active) then raise exception 'Open an active season book before importing league fixtures.'; end if;
  select count(*) into invalid_count from jsonb_array_elements(p_rows) r
  where coalesce(trim(r->>'date'),'') = '' or coalesce(trim(r->>'opponent'),'') = ''
     or upper(trim(coalesce(r->>'home_away',''))) not in ('H','A')
     or coalesce(trim(r->>'season'),'') <> p_season
     or coalesce(trim(r->>'competition'),'') = ''
     or coalesce(trim(r->>'time'),'') = '' or coalesce(r->>'venue','') is null;
  if invalid_count > 0 then raise exception 'One or more fixture rows are incomplete or have a different season.'; end if;
  if exists(select 1 from jsonb_array_elements(p_rows) r where (r->>'date')::date is null) then raise exception 'A fixture date is invalid.'; end if;
  if exists(select 1 from jsonb_array_elements(p_rows) r group by (r->>'date')::date,lower(trim(r->>'opponent')),upper(trim(r->>'home_away')) having count(*)>1) then
    raise exception 'The CSV contains duplicate fixtures.';
  end if;
  select count(*) into removed from public.matches where season=p_season and status='upcoming' and coalesce(competition_type,'league')='league';
  insert into public.fixture_archives(season,archived_rows,removed_count,created_by)
    select p_season,coalesce(jsonb_agg(to_jsonb(m) order by m.match_date,m.kick_off),'[]'::jsonb),removed,auth.uid()
    from public.matches m where m.season=p_season and m.status='upcoming' and coalesce(m.competition_type,'league')='league'
    returning id into archive_id;
  delete from public.matches where season=p_season and status='upcoming' and coalesce(competition_type,'league')='league';
  insert into public.matches(season,competition_type,competition,opponent,home_away,match_date,kick_off,venue,status)
  select p_season,'league',trim(r->>'competition'),trim(r->>'opponent'),upper(trim(r->>'home_away')),
         (r->>'date')::date,(r->>'time')::time,nullif(trim(r->>'venue'),''),'upcoming'
  from jsonb_array_elements(p_rows) r;
  get diagnostics added = row_count;
  update public.fixture_archives set inserted_count=added where id=archive_id;
  return jsonb_build_object('archive_id',archive_id,'removed',removed,'added',added,'season',p_season);
end; $$;
revoke all on function public.replace_league_fixtures(text,jsonb) from public,anon;
grant execute on function public.replace_league_fixtures(text,jsonb) to authenticated;

-- Database-level kickoff guard; no arbitrary cutoff after kickoff.
create or replace function public.enforce_match_result_after_kickoff() returns trigger
language plpgsql set search_path=public,pg_temp as $$
declare scheduled_at timestamptz;
begin
  if new.status='completed' then
    if new.masters_goals is null or new.opponent_goals is null then raise exception 'Enter both final scores.'; end if;
    scheduled_at := (new.match_date+coalesce(new.kick_off,time '23:59:59')) at time zone 'Africa/Blantyre';
    if statement_timestamp()<scheduled_at then raise exception 'This match is not available for result entry until kickoff.'; end if;
  end if;
  new.updated_at:=now();
  return new;
end; $$;
drop trigger if exists matches_result_after_kickoff on public.matches;
create trigger matches_result_after_kickoff before insert or update of status,match_date,kick_off,masters_goals,opponent_goals on public.matches for each row execute function public.enforce_match_result_after_kickoff();
