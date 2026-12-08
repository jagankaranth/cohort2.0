-- ============================================================================
-- Cohorts v3: what the admin panel needs on top of v2.sql.
-- Run AFTER v2.sql, in the Supabase SQL editor. Safe to re-run. Nothing here deletes data.
-- ============================================================================

-- 1. Team: taking someone off the team keeps them on the workshops they taught.
--    (Deleting the host row would drop them from those workshops.)
alter table public.hosts add column if not exists archived_at timestamptz;

-- 2. A draft can be saved before it has a title. Published and cancelled
--    workshops still need one.
alter table public.workshops drop constraint if exists workshops_title_check;
alter table public.workshops
  add constraint workshops_title_check
  check (status = 'draft' or char_length(btrim(title)) >= 2);

-- 3. Two workshops can't share a page address.
create unique index if not exists workshops_slug_key on public.workshops (slug);
