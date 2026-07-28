-- =========================================================================
-- MIGRATION: ADD MODERATION & STAGING QUEUES
-- Run this in your Supabase SQL Editor
-- =========================================================================

-- 1. Alter actors table
alter table public.actors 
  add column if not exists status text not null default 'pending_review' check (status in ('pending_review', 'approved', 'rejected')),
  add column if not exists scraped_at timestamp with time zone default now(),
  add column if not exists approved_at timestamp with time zone,
  add column if not exists source_url text;

-- 2. Alter templates table
alter table public.templates 
  add column if not exists status text not null default 'pending_review' check (status in ('pending_review', 'approved', 'rejected')),
  add column if not exists scraped_at timestamp with time zone default now(),
  add column if not exists approved_at timestamp with time zone,
  add column if not exists source_url text;

-- 3. Alter soundboard_clips table
alter table public.soundboard_clips 
  add column if not exists status text not null default 'pending_review' check (status in ('pending_review', 'approved', 'rejected')),
  add column if not exists scraped_at timestamp with time zone default now(),
  add column if not exists approved_at timestamp with time zone,
  add column if not exists source_url text;

-- 4. Mark all current records as approved so they stay visible
update public.actors set status = 'approved' where status = 'pending_review';
update public.templates set status = 'approved' where status = 'pending_review';
update public.soundboard_clips set status = 'approved' where status = 'pending_review';

-- 5. Revise public select policies to restrict anonymous reads to approved items only
drop policy if exists "Allow public read on actors" on public.actors;
create policy "Allow public read on actors" on public.actors for select using (status = 'approved');

drop policy if exists "Allow public read on templates" on public.templates;
create policy "Allow public read on templates" on public.templates for select using (status = 'approved');

drop policy if exists "Allow public read on soundboard_clips" on public.soundboard_clips;
create policy "Allow public read on soundboard_clips" on public.soundboard_clips for select using (status = 'approved');
