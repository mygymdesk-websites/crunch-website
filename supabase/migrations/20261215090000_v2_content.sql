-- ===========================================================================
-- V2 redesign (client templates, 13 Dec 2026) — content Crunch types in.
--
-- The client's boards draw several blocks with no MyGymDesk source. Agreed
-- 15 Dec: give each an admin field, and hide the block until it is filled.
--
--   per gym      amenities list, Google rating + review count (+ link)
--   per coach    "Ask me about", PT level
--   site-wide    member count with an on/off switch
--   new table    testimonials (curated quotes; the block hides until 3 exist)
--
-- ADDITIVE ONLY. Every column is nullable or defaulted, no existing column or
-- policy changes meaning, and the public site reads these through separate,
-- fail-soft queries — so the current production code keeps working whether or
-- not this has been applied, and the new code works before it is.
-- ===========================================================================

-- ---------------------------------------------------------------------------
-- Per-gym extras
-- ---------------------------------------------------------------------------
alter table public.site_settings
  add column if not exists amenities text[] not null default '{}',
  add column if not exists google_rating numeric(2,1),
  add column if not exists google_review_count integer,
  add column if not exists google_reviews_url text;

alter table public.site_settings
  drop constraint if exists site_settings_google_rating_range,
  add constraint site_settings_google_rating_range
    check (google_rating is null or (google_rating >= 1 and google_rating <= 5)),
  drop constraint if exists site_settings_google_review_count_nonneg,
  add constraint site_settings_google_review_count_nonneg
    check (google_review_count is null or google_review_count >= 0),
  drop constraint if exists site_settings_amenities_size,
  add constraint site_settings_amenities_size
    check (coalesce(array_length(amenities, 1), 0) <= 24);

comment on column public.site_settings.amenities is
  'Branch page "Amenities" list. Not in MyGymDesk. Empty hides the block.';
comment on column public.site_settings.google_rating is
  'Google Business Profile rating, typed in by Crunch (1.0–5.0). Null hides the badge.';

-- A separate view, so site_settings_public (read by every page) is untouched.
create or replace view public.site_settings_extras
with (security_invoker = false)
as
  select id, slug, amenities, google_rating, google_review_count, google_reviews_url
  from public.site_settings
  where is_active;

comment on view public.site_settings_extras is
  'V2 per-gym display extras for active gyms. Read fail-soft by the site.';

grant select on public.site_settings_extras to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Coaches
-- ---------------------------------------------------------------------------
alter table public.trainers
  add column if not exists ask_me_about text,
  add column if not exists pt_level text;

alter table public.trainers
  drop constraint if exists trainers_ask_me_about_len,
  add constraint trainers_ask_me_about_len
    check (ask_me_about is null or length(ask_me_about) <= 80),
  drop constraint if exists trainers_pt_level_len,
  add constraint trainers_pt_level_len
    check (pt_level is null or length(pt_level) <= 40);

drop view if exists public.trainers_public;

create view public.trainers_public
with (security_invoker = false)
as
  select id, name, role, specialism, location_id, image_url, display_order,
         ask_me_about, pt_level
  from public.trainers
  where is_published
  order by display_order, name;

comment on view public.trainers_public is
  'Published trainers only. Omits is_published and the timestamps.';

grant select on public.trainers_public to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Testimonials — curated by Crunch from Google reviews, with permission.
-- First name + gym only, per the Home board.
-- ---------------------------------------------------------------------------
create table if not exists public.testimonials (
  id            uuid primary key default gen_random_uuid(),
  quote         text not null,
  first_name    text not null,
  member_since  integer,
  location_id   uuid references public.site_settings (id) on delete set null,
  display_order integer not null default 0,
  is_published  boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),

  constraint testimonials_quote_len check (length(btrim(quote)) between 10 and 600),
  constraint testimonials_first_name_len check (length(btrim(first_name)) between 1 and 40),
  constraint testimonials_member_since_range
    check (member_since is null or member_since between 2000 and 2100)
);

comment on table public.testimonials is
  'Member quotes for the Home "Why members stay" block. Unpublished by default;
   the block stays hidden until three are published.';

drop trigger if exists testimonials_set_updated_at on public.testimonials;
create trigger testimonials_set_updated_at
  before update on public.testimonials
  for each row execute function public.set_updated_at();

create or replace view public.testimonials_public
with (security_invoker = false)
as
  select id, quote, first_name, member_since, location_id, display_order
  from public.testimonials
  where is_published
  order by display_order, created_at;

alter table public.testimonials enable row level security;
revoke all on public.testimonials from anon, authenticated;
grant select on public.testimonials_public to anon, authenticated, service_role;
grant all on public.testimonials to service_role;
grant select, insert, update, delete on public.testimonials to authenticated;

drop policy if exists testimonials_admin_all on public.testimonials;
create policy testimonials_admin_all
  on public.testimonials
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Site-wide stats — one row.
-- ---------------------------------------------------------------------------
create table if not exists public.site_stats (
  id                boolean primary key default true,
  member_count      integer,
  show_member_count boolean not null default false,
  updated_at        timestamptz not null default now(),

  constraint site_stats_singleton check (id),
  constraint site_stats_member_count_nonneg check (member_count is null or member_count >= 0)
);

comment on table public.site_stats is
  'Hero "1,200+ members" chip. Rounded DOWN to the nearest 100 on the site,
   and only shown when show_member_count is on.';

insert into public.site_stats (id) values (true) on conflict (id) do nothing;

drop trigger if exists site_stats_set_updated_at on public.site_stats;
create trigger site_stats_set_updated_at
  before update on public.site_stats
  for each row execute function public.set_updated_at();

alter table public.site_stats enable row level security;
revoke all on public.site_stats from anon, authenticated;
grant select on public.site_stats to anon, authenticated;
grant update on public.site_stats to authenticated;
grant all on public.site_stats to service_role;

drop policy if exists site_stats_read on public.site_stats;
create policy site_stats_read
  on public.site_stats
  for select
  to anon, authenticated
  using (true);

drop policy if exists site_stats_admin_write on public.site_stats;
create policy site_stats_admin_write
  on public.site_stats
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());
