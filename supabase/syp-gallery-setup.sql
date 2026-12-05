-- SYP ON CAFÉ gallery setup (run once in Supabase SQL Editor)
create table if not exists public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('photo','reel','barista')),
  title text not null default '',
  media_url text not null,
  storage_path text,
  created_at timestamptz not null default now()
);
alter table public.gallery_items enable row level security;
alter table public.gallery_items drop constraint if exists gallery_items_type_check;
alter table public.gallery_items add constraint gallery_items_type_check check (type in ('photo','reel','barista'));

drop policy if exists "Gallery items are publicly readable" on public.gallery_items;
create policy "Gallery items are publicly readable" on public.gallery_items
for select using (true);

drop policy if exists "Only SYP admins can add gallery items" on public.gallery_items;
create policy "Only SYP admins can add gallery items" on public.gallery_items
for insert to authenticated
with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Only SYP admins can delete gallery items" on public.gallery_items;
create policy "Only SYP admins can delete gallery items" on public.gallery_items
for delete to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('syp-gallery', 'syp-gallery', true, 5242880, array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do update set public = true, file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif'];

drop policy if exists "Public can view SYP gallery images" on storage.objects;
create policy "Public can view SYP gallery images" on storage.objects
for select using (bucket_id = 'syp-gallery');

drop policy if exists "SYP admins can upload gallery images" on storage.objects;
create policy "SYP admins can upload gallery images" on storage.objects
for insert to authenticated
with check (bucket_id = 'syp-gallery' and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "SYP admins can delete gallery images" on storage.objects;
create policy "SYP admins can delete gallery images" on storage.objects
for delete to authenticated
using (bucket_id = 'syp-gallery' and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- Customer uploads are stored in community/ and remain pending until an admin approves them.
create table if not exists public.gallery_submissions (
  id uuid primary key default gen_random_uuid(),
  name text not null default '',
  media_url text not null,
  storage_path text not null,
  created_at timestamptz not null default now(),
  constraint gallery_submissions_name_length check (char_length(name) between 1 and 70),
  constraint gallery_submissions_storage_path check (storage_path like 'community/%'),
  constraint gallery_submissions_media_url check (media_url like '%/storage/v1/object/public/syp-gallery/community/%')
);
alter table public.gallery_submissions enable row level security;
alter table public.gallery_submissions drop constraint if exists gallery_submissions_name_length;
alter table public.gallery_submissions add constraint gallery_submissions_name_length check (char_length(name) between 1 and 70);
alter table public.gallery_submissions drop constraint if exists gallery_submissions_storage_path;
alter table public.gallery_submissions add constraint gallery_submissions_storage_path check (storage_path like 'community/%');
alter table public.gallery_submissions drop constraint if exists gallery_submissions_media_url;
alter table public.gallery_submissions add constraint gallery_submissions_media_url check (media_url like '%/storage/v1/object/public/syp-gallery/community/%');

revoke all on table public.gallery_submissions from anon, authenticated;
grant insert on table public.gallery_submissions to anon, authenticated;
grant select, delete on table public.gallery_submissions to authenticated;

drop policy if exists "Visitors can submit SYP Fam photos" on public.gallery_submissions;
create policy "Visitors can submit SYP Fam photos"
on public.gallery_submissions for insert to anon, authenticated
with check (
  char_length(trim(name)) between 1 and 70
  and storage_path like 'community/%'
  and media_url like '%/storage/v1/object/public/syp-gallery/community/%'
);

drop policy if exists "SYP admins can view photo submissions" on public.gallery_submissions;
drop policy if exists "SYP admins can review photo submissions" on public.gallery_submissions;
create policy "SYP admins can view photo submissions"
on public.gallery_submissions for select to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "SYP admins can delete photo submissions" on public.gallery_submissions;
drop policy if exists "SYP admins can remove photo submissions" on public.gallery_submissions;
create policy "SYP admins can delete photo submissions"
on public.gallery_submissions for delete to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Visitors can upload SYP Fam submissions" on storage.objects;
create policy "Visitors can upload SYP Fam submissions"
on storage.objects for insert to anon, authenticated
with check (
  bucket_id = 'syp-gallery'
  and (storage.foldername(name))[1] = 'community'
  and lower(storage.extension(name)) in ('jpg','jpeg','png','webp')
);

-- First create your admin account in Supabase Dashboard > Authentication > Users.
-- Set app_metadata.role = admin for the authorized SYP account only.
