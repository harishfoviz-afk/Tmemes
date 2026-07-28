-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- =========================================================================
-- 1. ACTORS TABLE
-- =========================================================================
create table if not exists public.actors (
    id uuid default uuid_generate_v4() primary key,
    name text not null unique,
    slug text not null unique,
    profile_image_url text,
    popularity_score integer default 0,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- =========================================================================
-- 2. EMOTIONS TABLE
-- =========================================================================
create table if not exists public.emotions (
    id uuid default uuid_generate_v4() primary key,
    name text not null unique,
    slug text not null unique,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- =========================================================================
-- 3. TEMPLATES TABLE
-- =========================================================================
create table if not exists public.templates (
    id uuid default uuid_generate_v4() primary key,
    title text not null,
    image_url text not null,
    movie_name text,
    dialogue text,
    tags text[] default '{}'::text[],
    popularity_score integer default 0,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Many-to-Many: Template to Actors
create table if not exists public.template_actors (
    template_id uuid references public.templates(id) on delete cascade,
    actor_id uuid references public.actors(id) on delete cascade,
    primary key (template_id, actor_id)
);

-- Many-to-Many: Template to Emotions
create table if not exists public.template_emotions (
    template_id uuid references public.templates(id) on delete cascade,
    emotion_id uuid references public.emotions(id) on delete cascade,
    primary key (template_id, emotion_id)
);

-- =========================================================================
-- 4. SOUNDBOARD CLIPS TABLE
-- =========================================================================
create table if not exists public.soundboard_clips (
    id uuid default uuid_generate_v4() primary key,
    title text not null,
    audio_url text not null,
    dialogue text not null,
    movie_name text,
    actor_id uuid references public.actors(id) on delete set null,
    popularity_score integer default 0,
    tags text[] default '{}'::text[],
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- =========================================================================
-- 5. COMMUNITY MEMES TABLE (UGC)
-- =========================================================================
create table if not exists public.community_memes (
    id uuid default uuid_generate_v4() primary key,
    template_id uuid references public.templates(id) on delete set null,
    image_url text not null,
    title text,
    upvotes integer default 0,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- =========================================================================
-- 6. UPVOTES TABLE
-- =========================================================================
create table if not exists public.upvotes (
    id uuid default uuid_generate_v4() primary key,
    meme_id uuid references public.community_memes(id) on delete cascade,
    identifier text not null, -- SHA-256 hash of IP/Session ID
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    constraint unique_meme_upvote unique (meme_id, identifier)
);

-- =========================================================================
-- FULL-TEXT SEARCH INDEXES
-- =========================================================================
-- Setup fts on templates
alter table public.templates drop column if exists fts;
alter table public.templates add column fts tsvector;

create or replace function public.templates_update_fts()
returns trigger as $$
begin
  new.fts := to_tsvector('english', coalesce(new.title, '') || ' ' || coalesce(new.movie_name, '') || ' ' || coalesce(new.dialogue, '') || ' ' || array_to_string(new.tags, ' '));
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists templates_fts_trigger on public.templates;
create trigger templates_fts_trigger
before insert or update on public.templates
for each row execute function public.templates_update_fts();

create index if not exists templates_fts_idx on public.templates using gin(fts);

-- Setup fts on soundboard clips
alter table public.soundboard_clips drop column if exists fts;
alter table public.soundboard_clips add column fts tsvector;

create or replace function public.soundboard_clips_update_fts()
returns trigger as $$
begin
  new.fts := to_tsvector('english', coalesce(new.title, '') || ' ' || coalesce(new.movie_name, '') || ' ' || coalesce(new.dialogue, '') || ' ' || array_to_string(new.tags, ' '));
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists soundboard_clips_fts_trigger on public.soundboard_clips;
create trigger soundboard_clips_fts_trigger
before insert or update on public.soundboard_clips
for each row execute function public.soundboard_clips_update_fts();

create index if not exists soundboard_clips_fts_idx on public.soundboard_clips using gin(fts);

-- =========================================================================
-- ROW LEVEL SECURITY (RLS) & POLICIES
-- =========================================================================
alter table public.actors enable row level security;
alter table public.emotions enable row level security;
alter table public.templates enable row level security;
alter table public.template_actors enable row level security;
alter table public.template_emotions enable row level security;
alter table public.soundboard_clips enable row level security;
alter table public.community_memes enable row level security;
alter table public.upvotes enable row level security;

-- Policies: Anonymous Select/Read Access
create policy "Allow public read on actors" on public.actors for select using (status = 'approved');
create policy "Allow public read on emotions" on public.emotions for select using (true);
create policy "Allow public read on templates" on public.templates for select using (status = 'approved');
create policy "Allow public read on template_actors" on public.template_actors for select using (true);
create policy "Allow public read on template_emotions" on public.template_emotions for select using (true);
create policy "Allow public read on soundboard_clips" on public.soundboard_clips for select using (status = 'approved');
create policy "Allow public read on community_memes" on public.community_memes for select using (true);
create policy "Allow public read on upvotes" on public.upvotes for select using (true);

-- Policies: UGC uploads & upvotes
create policy "Allow public insert on community_memes" on public.community_memes for insert with check (true);
create policy "Allow public insert on upvotes" on public.upvotes for insert with check (true);

-- Policies: Service Role / Admin Write Access
-- For local convenience, service role has bypass anyway, but we declare policies for clarity.
create policy "Allow admin write on actors" on public.actors for all using (auth.role() = 'service_role');
create policy "Allow admin write on emotions" on public.emotions for all using (auth.role() = 'service_role');
create policy "Allow admin write on templates" on public.templates for all using (auth.role() = 'service_role');
create policy "Allow admin write on template_actors" on public.template_actors for all using (auth.role() = 'service_role');
create policy "Allow admin write on template_emotions" on public.template_emotions for all using (auth.role() = 'service_role');
create policy "Allow admin write on soundboard_clips" on public.soundboard_clips for all using (auth.role() = 'service_role');
create policy "Allow admin update on community_memes" on public.community_memes for update using (auth.role() = 'service_role');
create policy "Allow admin delete on community_memes" on public.community_memes for delete using (auth.role() = 'service_role');

-- =========================================================================
-- SUPABASE STORAGE BUCKET & POLICIES SETUP
-- =========================================================================
-- Create buckets
insert into storage.buckets (id, name, public)
values 
  ('meme-templates', 'meme-templates', true),
  ('meme-audio', 'meme-audio', true),
  ('user-exports', 'user-exports', true)
on conflict (id) do nothing;

-- Select policies (Public Reads)
create policy "Public Access to Templates" on storage.objects for select using (bucket_id = 'meme-templates');
create policy "Public Access to Audio" on storage.objects for select using (bucket_id = 'meme-audio');
create policy "Public Access to User Exports" on storage.objects for select using (bucket_id = 'user-exports');

-- Insert policies (Public uploads to user-exports for Meme Creator)
create policy "Allow Anonymous Uploads to User Exports" on storage.objects for insert with check (bucket_id = 'user-exports');

-- Manage policies (Service Role / Admin write permissions)
create policy "Allow Admin to manage Templates" on storage.objects for all using (auth.role() = 'service_role');
create policy "Allow Admin to manage Audio" on storage.objects for all using (auth.role() = 'service_role');
create policy "Allow Admin to manage User Exports" on storage.objects for all using (auth.role() = 'service_role');

-- =========================================================================
-- ADD MODERATION & STAGING QUEUES
-- =========================================================================
alter table public.actors 
  add column if not exists status text not null default 'pending_review' check (status in ('pending_review', 'approved', 'rejected')),
  add column if not exists scraped_at timestamp with time zone default now(),
  add column if not exists approved_at timestamp with time zone,
  add column if not exists source_url text;

alter table public.templates 
  add column if not exists status text not null default 'pending_review' check (status in ('pending_review', 'approved', 'rejected')),
  add column if not exists scraped_at timestamp with time zone default now(),
  add column if not exists approved_at timestamp with time zone,
  add column if not exists source_url text;

alter table public.soundboard_clips 
  add column if not exists status text not null default 'pending_review' check (status in ('pending_review', 'approved', 'rejected')),
  add column if not exists scraped_at timestamp with time zone default now(),
  add column if not exists approved_at timestamp with time zone,
  add column if not exists source_url text;
