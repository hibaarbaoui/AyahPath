-- =====================================================================
-- AyahPath: Supabase schema (AyahPath application schema)
-- Run this whole file once in: Supabase Dashboard -> SQL Editor -> New query
-- =====================================================================

create extension if not exists pgcrypto;

-- Keeps updated_date fresh on every UPDATE
create or replace function public.set_updated_date()
returns trigger language plpgsql as $$
begin
  new.updated_date = now();
  return new;
end $$;

-- ---------------------------------------------------------------------
-- profiles  (stores account roles and profile details: role + full_name)
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  email        text,
  full_name    text,
  role         text not null default 'user' check (role in ('admin','user')),
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- A signed-in user may never change their own role from the browser.
-- (The SQL editor and the server's service-role key are allowed.)
create or replace function public.protect_profile_role()
returns trigger language plpgsql as $$
begin
  if new.role is distinct from old.role and current_user in ('anon','authenticated') then
    raise exception 'role can only be changed by an administrator via the server';
  end if;
  return new;
end $$;

drop trigger if exists profiles_protect_role on public.profiles;
create trigger profiles_protect_role before update on public.profiles
  for each row execute function public.protect_profile_role();
drop trigger if exists profiles_updated on public.profiles;
create trigger profiles_updated before update on public.profiles
  for each row execute function public.set_updated_date();

-- Create a profile automatically for every new auth user
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', ''))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());


-- ---------------------------------------------------------------------
-- Activity
-- ---------------------------------------------------------------------
create table if not exists public."activity" (
  id uuid primary key default gen_random_uuid(),
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by_id uuid default auth.uid(),
  created_by text default (auth.jwt() ->> 'email'),
  "type" text not null check ("type" in ('reading', 'listening', 'memorization', 'revision', 'adhkar', 'hadith', 'understanding')),
  "label" text,
  "surah" double precision,
  "ayah" double precision,
  "count" double precision,
  "minutes" double precision,
  "activity_date" text not null
);
create index if not exists "activity_owner_idx" on public."activity" (created_by_id);
drop trigger if exists "activity_updated" on public."activity";
create trigger "activity_updated" before update on public."activity" for each row execute function public.set_updated_date();
alter table public."activity" enable row level security;
drop policy if exists "activity_select" on public."activity";
create policy "activity_select" on public."activity" for select to authenticated
  using (created_by_id = auth.uid());
drop policy if exists "activity_insert" on public."activity";
create policy "activity_insert" on public."activity" for insert to authenticated
  with check (created_by_id = auth.uid());
drop policy if exists "activity_update" on public."activity";
create policy "activity_update" on public."activity" for update to authenticated
  using (created_by_id = auth.uid())
  with check (created_by_id = auth.uid());
drop policy if exists "activity_delete" on public."activity";
create policy "activity_delete" on public."activity" for delete to authenticated
  using (created_by_id = auth.uid());

-- ---------------------------------------------------------------------
-- AdhkarItem
-- ---------------------------------------------------------------------
create table if not exists public."adhkar_item" (
  id uuid primary key default gen_random_uuid(),
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by_id uuid default auth.uid(),
  created_by text default (auth.jwt() ->> 'email'),
  "category" text not null check ("category" in ('morning', 'evening', 'sleep', 'waking', 'daily', 'general')),
  "title" text,
  "arabic" text not null,
  "translation_en" text,
  "translation_fr" text,
  "transliteration" text,
  "reference" text,
  "repeat_count" double precision,
  "sort_order" double precision,
  "published" boolean default true
);
create index if not exists "adhkar_item_owner_idx" on public."adhkar_item" (created_by_id);
drop trigger if exists "adhkar_item_updated" on public."adhkar_item";
create trigger "adhkar_item_updated" before update on public."adhkar_item" for each row execute function public.set_updated_date();
alter table public."adhkar_item" enable row level security;
drop policy if exists "adhkar_item_select" on public."adhkar_item";
create policy "adhkar_item_select" on public."adhkar_item" for select to authenticated
  using ("published" = true or public.is_admin());
drop policy if exists "adhkar_item_insert" on public."adhkar_item";
create policy "adhkar_item_insert" on public."adhkar_item" for insert to authenticated
  with check (public.is_admin());
drop policy if exists "adhkar_item_update" on public."adhkar_item";
create policy "adhkar_item_update" on public."adhkar_item" for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());
drop policy if exists "adhkar_item_delete" on public."adhkar_item";
create policy "adhkar_item_delete" on public."adhkar_item" for delete to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------
-- AdhkarProgress
-- ---------------------------------------------------------------------
create table if not exists public."adhkar_progress" (
  id uuid primary key default gen_random_uuid(),
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by_id uuid default auth.uid(),
  created_by text default (auth.jwt() ->> 'email'),
  "item_id" text not null,
  "category" text,
  "count" double precision default 0,
  "completed_on" text,
  "last_opened" text
);
create index if not exists "adhkar_progress_owner_idx" on public."adhkar_progress" (created_by_id);
drop trigger if exists "adhkar_progress_updated" on public."adhkar_progress";
create trigger "adhkar_progress_updated" before update on public."adhkar_progress" for each row execute function public.set_updated_date();
alter table public."adhkar_progress" enable row level security;
drop policy if exists "adhkar_progress_select" on public."adhkar_progress";
create policy "adhkar_progress_select" on public."adhkar_progress" for select to authenticated
  using (created_by_id = auth.uid());
drop policy if exists "adhkar_progress_insert" on public."adhkar_progress";
create policy "adhkar_progress_insert" on public."adhkar_progress" for insert to authenticated
  with check (created_by_id = auth.uid());
drop policy if exists "adhkar_progress_update" on public."adhkar_progress";
create policy "adhkar_progress_update" on public."adhkar_progress" for update to authenticated
  using (created_by_id = auth.uid())
  with check (created_by_id = auth.uid());
drop policy if exists "adhkar_progress_delete" on public."adhkar_progress";
create policy "adhkar_progress_delete" on public."adhkar_progress" for delete to authenticated
  using (created_by_id = auth.uid());

-- ---------------------------------------------------------------------
-- AuditLog
-- ---------------------------------------------------------------------
create table if not exists public."audit_log" (
  id uuid primary key default gen_random_uuid(),
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by_id uuid default auth.uid(),
  created_by text default (auth.jwt() ->> 'email'),
  "action" text not null,
  "target" text,
  "detail" text
);
create index if not exists "audit_log_owner_idx" on public."audit_log" (created_by_id);
drop trigger if exists "audit_log_updated" on public."audit_log";
create trigger "audit_log_updated" before update on public."audit_log" for each row execute function public.set_updated_date();
alter table public."audit_log" enable row level security;
drop policy if exists "audit_log_select" on public."audit_log";
create policy "audit_log_select" on public."audit_log" for select to authenticated
  using (public.is_admin());
drop policy if exists "audit_log_insert" on public."audit_log";
create policy "audit_log_insert" on public."audit_log" for insert to authenticated
  with check (public.is_admin());
drop policy if exists "audit_log_update" on public."audit_log";
create policy "audit_log_update" on public."audit_log" for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());
drop policy if exists "audit_log_delete" on public."audit_log";
create policy "audit_log_delete" on public."audit_log" for delete to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------
-- Bookmark
-- ---------------------------------------------------------------------
create table if not exists public."bookmark" (
  id uuid primary key default gen_random_uuid(),
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by_id uuid default auth.uid(),
  created_by text default (auth.jwt() ->> 'email'),
  "surah" double precision not null,
  "surah_name" text,
  "ayah" double precision not null,
  "text_preview" text,
  "collection_id" text
);
create index if not exists "bookmark_owner_idx" on public."bookmark" (created_by_id);
drop trigger if exists "bookmark_updated" on public."bookmark";
create trigger "bookmark_updated" before update on public."bookmark" for each row execute function public.set_updated_date();
alter table public."bookmark" enable row level security;
drop policy if exists "bookmark_select" on public."bookmark";
create policy "bookmark_select" on public."bookmark" for select to authenticated
  using (created_by_id = auth.uid());
drop policy if exists "bookmark_insert" on public."bookmark";
create policy "bookmark_insert" on public."bookmark" for insert to authenticated
  with check (created_by_id = auth.uid());
drop policy if exists "bookmark_update" on public."bookmark";
create policy "bookmark_update" on public."bookmark" for update to authenticated
  using (created_by_id = auth.uid())
  with check (created_by_id = auth.uid());
drop policy if exists "bookmark_delete" on public."bookmark";
create policy "bookmark_delete" on public."bookmark" for delete to authenticated
  using (created_by_id = auth.uid());

-- ---------------------------------------------------------------------
-- Collection
-- ---------------------------------------------------------------------
create table if not exists public."collection" (
  id uuid primary key default gen_random_uuid(),
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by_id uuid default auth.uid(),
  created_by text default (auth.jwt() ->> 'email'),
  "name" text not null,
  "description" text
);
create index if not exists "collection_owner_idx" on public."collection" (created_by_id);
drop trigger if exists "collection_updated" on public."collection";
create trigger "collection_updated" before update on public."collection" for each row execute function public.set_updated_date();
alter table public."collection" enable row level security;
drop policy if exists "collection_select" on public."collection";
create policy "collection_select" on public."collection" for select to authenticated
  using (created_by_id = auth.uid());
drop policy if exists "collection_insert" on public."collection";
create policy "collection_insert" on public."collection" for insert to authenticated
  with check (created_by_id = auth.uid());
drop policy if exists "collection_update" on public."collection";
create policy "collection_update" on public."collection" for update to authenticated
  using (created_by_id = auth.uid())
  with check (created_by_id = auth.uid());
drop policy if exists "collection_delete" on public."collection";
create policy "collection_delete" on public."collection" for delete to authenticated
  using (created_by_id = auth.uid());

-- ---------------------------------------------------------------------
-- Favorite
-- ---------------------------------------------------------------------
create table if not exists public."favorite" (
  id uuid primary key default gen_random_uuid(),
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by_id uuid default auth.uid(),
  created_by text default (auth.jwt() ->> 'email'),
  "kind" text not null check ("kind" in ('adhkar', 'hadith')),
  "ref_id" text not null,
  "title" text,
  "arabic" text,
  "source" text
);
create index if not exists "favorite_owner_idx" on public."favorite" (created_by_id);
drop trigger if exists "favorite_updated" on public."favorite";
create trigger "favorite_updated" before update on public."favorite" for each row execute function public.set_updated_date();
alter table public."favorite" enable row level security;
drop policy if exists "favorite_select" on public."favorite";
create policy "favorite_select" on public."favorite" for select to authenticated
  using (created_by_id = auth.uid());
drop policy if exists "favorite_insert" on public."favorite";
create policy "favorite_insert" on public."favorite" for insert to authenticated
  with check (created_by_id = auth.uid());
drop policy if exists "favorite_update" on public."favorite";
create policy "favorite_update" on public."favorite" for update to authenticated
  using (created_by_id = auth.uid())
  with check (created_by_id = auth.uid());
drop policy if exists "favorite_delete" on public."favorite";
create policy "favorite_delete" on public."favorite" for delete to authenticated
  using (created_by_id = auth.uid());

-- ---------------------------------------------------------------------
-- Memorization
-- ---------------------------------------------------------------------
create table if not exists public."memorization" (
  id uuid primary key default gen_random_uuid(),
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by_id uuid default auth.uid(),
  created_by text default (auth.jwt() ->> 'email'),
  "surah" double precision not null,
  "surah_name" text,
  "ayah" double precision not null,
  "arabic" text,
  "translation" text,
  "status" text not null check ("status" in ('learning', 'in_progress', 'memorized')),
  "updated_on" text
);
create index if not exists "memorization_owner_idx" on public."memorization" (created_by_id);
drop trigger if exists "memorization_updated" on public."memorization";
create trigger "memorization_updated" before update on public."memorization" for each row execute function public.set_updated_date();
alter table public."memorization" enable row level security;
drop policy if exists "memorization_select" on public."memorization";
create policy "memorization_select" on public."memorization" for select to authenticated
  using (created_by_id = auth.uid());
drop policy if exists "memorization_insert" on public."memorization";
create policy "memorization_insert" on public."memorization" for insert to authenticated
  with check (created_by_id = auth.uid());
drop policy if exists "memorization_update" on public."memorization";
create policy "memorization_update" on public."memorization" for update to authenticated
  using (created_by_id = auth.uid())
  with check (created_by_id = auth.uid());
drop policy if exists "memorization_delete" on public."memorization";
create policy "memorization_delete" on public."memorization" for delete to authenticated
  using (created_by_id = auth.uid());

-- ---------------------------------------------------------------------
-- ReadingProgress
-- ---------------------------------------------------------------------
create table if not exists public."reading_progress" (
  id uuid primary key default gen_random_uuid(),
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by_id uuid default auth.uid(),
  created_by text default (auth.jwt() ->> 'email'),
  "surah" double precision not null,
  "surah_name" text,
  "ayah" double precision not null,
  "surah_ayahs" double precision
);
create index if not exists "reading_progress_owner_idx" on public."reading_progress" (created_by_id);
drop trigger if exists "reading_progress_updated" on public."reading_progress";
create trigger "reading_progress_updated" before update on public."reading_progress" for each row execute function public.set_updated_date();
alter table public."reading_progress" enable row level security;
drop policy if exists "reading_progress_select" on public."reading_progress";
create policy "reading_progress_select" on public."reading_progress" for select to authenticated
  using (created_by_id = auth.uid());
drop policy if exists "reading_progress_insert" on public."reading_progress";
create policy "reading_progress_insert" on public."reading_progress" for insert to authenticated
  with check (created_by_id = auth.uid());
drop policy if exists "reading_progress_update" on public."reading_progress";
create policy "reading_progress_update" on public."reading_progress" for update to authenticated
  using (created_by_id = auth.uid())
  with check (created_by_id = auth.uid());
drop policy if exists "reading_progress_delete" on public."reading_progress";
create policy "reading_progress_delete" on public."reading_progress" for delete to authenticated
  using (created_by_id = auth.uid());

-- ---------------------------------------------------------------------
-- Reminder
-- ---------------------------------------------------------------------
create table if not exists public."reminder" (
  id uuid primary key default gen_random_uuid(),
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by_id uuid default auth.uid(),
  created_by text default (auth.jwt() ->> 'email'),
  "kind" text not null check ("kind" in ('reading', 'memorization', 'revision', 'adhkar')),
  "enabled" boolean default false,
  "time" text,
  "days" text[] default '{}'
);
create index if not exists "reminder_owner_idx" on public."reminder" (created_by_id);
drop trigger if exists "reminder_updated" on public."reminder";
create trigger "reminder_updated" before update on public."reminder" for each row execute function public.set_updated_date();
alter table public."reminder" enable row level security;
drop policy if exists "reminder_select" on public."reminder";
create policy "reminder_select" on public."reminder" for select to authenticated
  using (created_by_id = auth.uid());
drop policy if exists "reminder_insert" on public."reminder";
create policy "reminder_insert" on public."reminder" for insert to authenticated
  with check (created_by_id = auth.uid());
drop policy if exists "reminder_update" on public."reminder";
create policy "reminder_update" on public."reminder" for update to authenticated
  using (created_by_id = auth.uid())
  with check (created_by_id = auth.uid());
drop policy if exists "reminder_delete" on public."reminder";
create policy "reminder_delete" on public."reminder" for delete to authenticated
  using (created_by_id = auth.uid());

-- ---------------------------------------------------------------------
-- Revision
-- ---------------------------------------------------------------------
create table if not exists public."revision" (
  id uuid primary key default gen_random_uuid(),
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by_id uuid default auth.uid(),
  created_by text default (auth.jwt() ->> 'email'),
  "surah" double precision not null,
  "surah_name" text,
  "ayah" double precision not null,
  "arabic" text,
  "status" text not null check ("status" in ('pending', 'completed')),
  "due_date" text not null,
  "last_reviewed" text,
  "interval_days" double precision,
  "review_count" double precision default 0,
  "lapses" double precision default 0,
  "assessment" text check ("assessment" in ('easy', 'needs_practice', 'difficult'))
);
create index if not exists "revision_owner_idx" on public."revision" (created_by_id);
drop trigger if exists "revision_updated" on public."revision";
create trigger "revision_updated" before update on public."revision" for each row execute function public.set_updated_date();
alter table public."revision" enable row level security;
drop policy if exists "revision_select" on public."revision";
create policy "revision_select" on public."revision" for select to authenticated
  using (created_by_id = auth.uid());
drop policy if exists "revision_insert" on public."revision";
create policy "revision_insert" on public."revision" for insert to authenticated
  with check (created_by_id = auth.uid());
drop policy if exists "revision_update" on public."revision";
create policy "revision_update" on public."revision" for update to authenticated
  using (created_by_id = auth.uid())
  with check (created_by_id = auth.uid());
drop policy if exists "revision_delete" on public."revision";
create policy "revision_delete" on public."revision" for delete to authenticated
  using (created_by_id = auth.uid());

-- ---------------------------------------------------------------------
-- UserPreferences
-- ---------------------------------------------------------------------
create table if not exists public."user_preferences" (
  id uuid primary key default gen_random_uuid(),
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  created_by_id uuid default auth.uid(),
  created_by text default (auth.jwt() ->> 'email'),
  "language" text default 'en' not null check ("language" in ('en', 'fr', 'ar')),
  "theme" text default 'light' check ("theme" in ('light', 'dark', 'system')),
  "goals" text[] default '{}',
  "daily_reading_ayahs" double precision default 10,
  "daily_memorization_ayahs" double precision default 3,
  "daily_minutes" double precision default 15,
  "arabic_font_size" double precision default 32,
  "translation_edition" text default 'en.sahih',
  "reciter" text default 'ar.alafasy',
  "high_contrast" boolean default false,
  "reduced_motion" boolean default false,
  "onboarding_completed" boolean default false
);
create index if not exists "user_preferences_owner_idx" on public."user_preferences" (created_by_id);
drop trigger if exists "user_preferences_updated" on public."user_preferences";
create trigger "user_preferences_updated" before update on public."user_preferences" for each row execute function public.set_updated_date();
alter table public."user_preferences" enable row level security;
drop policy if exists "user_preferences_select" on public."user_preferences";
create policy "user_preferences_select" on public."user_preferences" for select to authenticated
  using (created_by_id = auth.uid());
drop policy if exists "user_preferences_insert" on public."user_preferences";
create policy "user_preferences_insert" on public."user_preferences" for insert to authenticated
  with check (created_by_id = auth.uid());
drop policy if exists "user_preferences_update" on public."user_preferences";
create policy "user_preferences_update" on public."user_preferences" for update to authenticated
  using (created_by_id = auth.uid())
  with check (created_by_id = auth.uid());
drop policy if exists "user_preferences_delete" on public."user_preferences";
create policy "user_preferences_delete" on public."user_preferences" for delete to authenticated
  using (created_by_id = auth.uid());

-- ---------------------------------------------------------------------
-- Permissions for the Supabase Data API.
-- New Supabase projects no longer grant access to tables you create yourself, which shows up in the app as
-- "permission denied for table ...". Row-level security (above) still decides which ROWS each user can touch.
-- ---------------------------------------------------------------------
grant usage on schema public to anon, authenticated, service_role;

-- Signed-in users: full access to the data tables (rows are limited by the policies above).
grant select, insert, update, delete on all tables in schema public to authenticated;
-- profiles: users may read and edit their own row only; they can never create or delete it from the browser.
revoke insert, delete on public.profiles from authenticated;

-- The server (service-role key): everything.
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;

-- Policies call this function, so signed-in users must be allowed to run it.
grant execute on function public.is_admin() to authenticated, service_role;

-- Anonymous visitors get no table access at all.
revoke all on all tables in schema public from anon;

-- Tables created later in this schema follow the same rules.
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant all on tables to service_role;

-- ---------------------------------------------------------------------
-- Make yourself the first administrator (replace the e-mail, run once
-- AFTER you have registered in the app):
--
--   update public.profiles set role = 'admin' where email = 'you@example.com';
-- ---------------------------------------------------------------------
