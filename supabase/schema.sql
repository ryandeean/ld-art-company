-- LD Art Company: stage 1 of the Requests feature.
-- Run this once in the Supabase dashboard: SQL Editor > New query > paste > Run.
-- Visitors can submit a request and upload reference photos, but cannot read
-- anything back. Requests are reviewed in the Supabase dashboard (Table Editor).

create table if not exists public.requests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 1 and 120),
  email text not null check (char_length(email) between 3 and 200),
  description text not null check (char_length(description) between 1 and 4000),
  style text check (char_length(style) <= 200),
  size text check (char_length(size) <= 120),
  budget text check (char_length(budget) <= 120),
  preferred_artist text check (char_length(preferred_artist) <= 120),
  photo_paths text[] not null default '{}'
    check (coalesce(array_length(photo_paths, 1), 0) <= 4),
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'declined', 'assigned', 'completed')),
  admin_notes text
);

alter table public.requests enable row level security;

drop policy if exists "Anyone can submit a request" on public.requests;
create policy "Anyone can submit a request"
  on public.requests for insert to anon
  with check (status = 'pending' and admin_notes is null);

-- Private bucket for reference photos: images only, 5 MB each.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('request-photos', 'request-photos', false, 5242880,
        array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "Anyone can upload request photos" on storage.objects;
create policy "Anyone can upload request photos"
  on storage.objects for insert to anon
  with check (bucket_id = 'request-photos');
