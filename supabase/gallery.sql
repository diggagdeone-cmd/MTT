-- Gallery CMS extension for the Supabase project configured in supabase-config.js.
-- Run once in Supabase SQL Editor after schema.sql. All writes are restricted to admins.

create table if not exists public.gallery (
  id uuid primary key default gen_random_uuid(),
  image_url text not null check (image_url ~* '^https://'),
  caption text not null check (char_length(caption) between 1 and 180),
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists gallery_published_created_idx on public.gallery (published, created_at desc);

alter table public.gallery enable row level security;
grant select on public.gallery to anon, authenticated;
grant insert, update, delete on public.gallery to authenticated;

drop policy if exists "Public can read published gallery" on public.gallery;
create policy "Public can read published gallery" on public.gallery
  for select to anon, authenticated
  using (published or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can insert gallery photos" on public.gallery;
create policy "Admins can insert gallery photos" on public.gallery
  for insert to authenticated
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
drop policy if exists "Admins can update gallery photos" on public.gallery;
create policy "Admins can update gallery photos" on public.gallery
  for update to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
drop policy if exists "Admins can delete gallery photos" on public.gallery;
create policy "Admins can delete gallery photos" on public.gallery
  for delete to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- A public bucket serves images by HTTPS. Storage writes and deletes remain admin-only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-gallery', 'site-gallery', true, 5242880, array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do update set public = true, file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif'];

drop policy if exists "Admins upload site gallery images" on storage.objects;
create policy "Admins upload site gallery images" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'site-gallery' and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
drop policy if exists "Admins update site gallery images" on storage.objects;
create policy "Admins update site gallery images" on storage.objects
  for update to authenticated
  using (bucket_id = 'site-gallery' and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check (bucket_id = 'site-gallery' and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
drop policy if exists "Admins delete site gallery images" on storage.objects;
create policy "Admins delete site gallery images" on storage.objects
  for delete to authenticated
  using (bucket_id = 'site-gallery' and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
