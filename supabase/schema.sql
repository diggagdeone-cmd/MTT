-- Create in the Supabase SQL Editor for the project configured in supabase-config.js.
-- Public visitors may read published stories and active players. Only users with
-- app_metadata.role = 'admin' may insert, update, or delete CMS records.

create table if not exists public.news (
  id uuid primary key default gen_random_uuid(),
  published_at date not null default current_date,
  category text not null check (char_length(category) between 1 and 60),
  title text not null check (char_length(title) between 1 and 180),
  body text not null check (char_length(body) > 0),
  image_url text,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint news_image_https check (image_url is null or image_url ~* '^https://')
);

-- CREATE TABLE IF NOT EXISTS does not change an existing table. This migration
-- handles projects where public.news was created before the published flag.
alter table public.news
  add column if not exists published boolean not null default false;

create table if not exists public.squad (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(full_name) between 1 and 120),
  shirt_number integer check (shirt_number between 1 and 99),
  position text not null check (char_length(position) between 1 and 80),
  photo_url text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint squad_photo_https check (photo_url is null or photo_url ~* '^https://')
);

create index if not exists news_published_date_idx on public.news (published, published_at desc);
create index if not exists squad_active_number_idx on public.squad (active, shirt_number);

alter table public.news enable row level security;
alter table public.squad enable row level security;

grant select on public.news, public.squad to anon, authenticated;
grant insert, update, delete on public.news, public.squad to authenticated;

drop policy if exists "Public can read published news" on public.news;
create policy "Public can read published news" on public.news
  for select to anon, authenticated using (published or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can insert news" on public.news;
create policy "Admins can insert news" on public.news
  for insert to authenticated with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
drop policy if exists "Admins can update news" on public.news;
create policy "Admins can update news" on public.news
  for update to authenticated using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin') with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
drop policy if exists "Admins can delete news" on public.news;
create policy "Admins can delete news" on public.news
  for delete to authenticated using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Public can read active squad" on public.squad;
create policy "Public can read active squad" on public.squad
  for select to anon, authenticated using (active or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
drop policy if exists "Admins can insert squad" on public.squad;
create policy "Admins can insert squad" on public.squad
  for insert to authenticated with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
drop policy if exists "Admins can update squad" on public.squad;
create policy "Admins can update squad" on public.squad
  for update to authenticated using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin') with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
drop policy if exists "Admins can delete squad" on public.squad;
create policy "Admins can delete squad" on public.squad
  for delete to authenticated using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- Admin provisioning is intentionally manual and owner-only:
-- 1. Create an Auth user in Supabase Dashboard > Authentication > Users.
-- 2. Set that user's app_metadata role to "admin" using a trusted server/admin process.
--    Never set admin role from client-side user metadata or expose a service-role key.
-- 3. Ask the user to sign out and back in after the role is applied so the JWT refreshes.
