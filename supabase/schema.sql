-- FMT Museum / AIIMS Patna
-- Run this complete script in Supabase Dashboard > SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  image_url text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.specimens (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete restrict,
  name text not null,
  catalogue_no text,
  description text,
  identifying_features text,
  educational_value text,
  image_url text,
  image_path text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists specimens_category_idx on public.specimens(category_id);
create index if not exists specimens_active_idx on public.specimens(is_active);
create index if not exists categories_order_idx on public.categories(sort_order);

create or replace function public.is_museum_admin()
returns boolean language sql stable security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

alter table public.admins enable row level security;
alter table public.categories enable row level security;
alter table public.specimens enable row level security;

-- Public visitors can read published categories and specimens.
drop policy if exists "Public read active categories" on public.categories;
create policy "Public read active categories" on public.categories
for select using (is_active = true or public.is_museum_admin());

drop policy if exists "Admins manage categories" on public.categories;
create policy "Admins manage categories" on public.categories
for all to authenticated using (public.is_museum_admin()) with check (public.is_museum_admin());

drop policy if exists "Public read active specimens" on public.specimens;
create policy "Public read active specimens" on public.specimens
for select using (is_active = true or public.is_museum_admin());

drop policy if exists "Admins manage specimens" on public.specimens;
create policy "Admins manage specimens" on public.specimens
for all to authenticated using (public.is_museum_admin()) with check (public.is_museum_admin());

drop policy if exists "Admins read own admin row" on public.admins;
create policy "Admins read own admin row" on public.admins
for select to authenticated using (user_id = auth.uid());

-- Storage bucket: public read for exhibit photos; admin-only uploads/changes/deletes.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('specimen-images', 'specimen-images', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = 5242880,
allowed_mime_types = array['image/jpeg','image/png','image/webp'];

drop policy if exists "Public view specimen images" on storage.objects;
create policy "Public view specimen images" on storage.objects
for select using (bucket_id = 'specimen-images');

drop policy if exists "Admins upload specimen images" on storage.objects;
create policy "Admins upload specimen images" on storage.objects
for insert to authenticated with check (bucket_id = 'specimen-images' and public.is_museum_admin());

drop policy if exists "Admins update specimen images" on storage.objects;
create policy "Admins update specimen images" on storage.objects
for update to authenticated using (bucket_id = 'specimen-images' and public.is_museum_admin())
with check (bucket_id = 'specimen-images' and public.is_museum_admin());

drop policy if exists "Admins delete specimen images" on storage.objects;
create policy "Admins delete specimen images" on storage.objects
for delete to authenticated using (bucket_id = 'specimen-images' and public.is_museum_admin());

-- IMPORTANT: create the first Auth user in Supabase Dashboard > Authentication > Users.
-- Then replace the UUID below with that user's ID and run:
-- insert into public.admins(user_id, display_name)
-- values ('PASTE-AUTH-USER-UUID-HERE', 'FMT Museum Administrator');
