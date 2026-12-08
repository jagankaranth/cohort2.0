-- ============================================================================
-- Cohorts v2: what the new website and admin need on top of the existing schema.
-- Run AFTER every other file in this folder, in the Supabase SQL editor.
-- Safe to re-run. Nothing here deletes data.
--
-- Compatible with the app that is live today, so both can run against the same
-- project during the switch:
--   * a published workshop keeps status 'active' (the admin calls it Published)
--   * a member cancelling keeps status 'CANCELLED' with removed_by null; an admin
--     removing someone keeps 'CANCELLED' with removed_by set (the admin's Removed tab)
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Workshops: the fields the new pages show
-- ---------------------------------------------------------------------------
alter table public.workshops add column if not exists title_italic   text;         -- the italic end of the title, "shortlisted."
alter table public.workshops add column if not exists tagline        text;         -- the line under the title, "Not just admired."
alter table public.workshops add column if not exists poster_lines  text[];       -- the title broken into lines on the cards, by hand: {Build a portfolio,that gets you,shortlisted.}
alter table public.workshops add column if not exists hidden         boolean not null default false;  -- off the list, link still works
alter table public.workshops add column if not exists published_at   timestamptz;
alter table public.workshops add column if not exists announced_at   timestamptz;  -- "a new workshop" email went out (once)
alter table public.workshops add column if not exists cancelled_at   timestamptz;
alter table public.workshops add column if not exists cancelled_by   text;
alter table public.workshops add column if not exists reminded_at    timestamptz;  -- the day-before reminder went out (once)
alter table public.workshops add column if not exists recording_mins int;
alter table public.workshops add column if not exists chapters       jsonb not null default '[]'::jsonb;  -- [{"t":"6:40","title":"..."}]

alter table public.workshops drop constraint if exists workshops_status_check;
alter table public.workshops
  add constraint workshops_status_check check (status in ('draft', 'active', 'cancelled'));

alter table public.workshops drop constraint if exists workshops_summary_check;
alter table public.workshops
  add constraint workshops_summary_check check (summary is null or char_length(summary) <= 320);

-- The kit: any number of files per workshop (the design shows Brief, Guide, Prompts).
create table if not exists public.workshop_files (
  id           uuid primary key default gen_random_uuid(),
  workshop_id  uuid not null references public.workshops (id) on delete cascade,
  position     int  not null default 0,
  title        text not null,
  line         text,
  file_url     text not null,           -- /uploads/resources/<file>, path only
  file_name    text,
  size_bytes   bigint,
  pages        int,
  created_at   timestamptz not null default now(),
  created_by   text
);
create index if not exists workshop_files_order_idx on public.workshop_files (workshop_id, position);
alter table public.workshop_files enable row level security;

-- The one notes PDF from before becomes the first kit file.
insert into public.workshop_files (workshop_id, position, title, line, file_url, file_name, size_bytes, pages)
select w.id, 0, coalesce(w.notes_title, 'The workshop notes'), w.notes_description,
       w.notes_file_url, w.notes_file_name, w.notes_size_bytes, w.notes_pages
from public.workshops w
where w.notes_file_url is not null
  and not exists (select 1 from public.workshop_files f where f.workshop_id = w.id);

-- Every "Email everyone" that went out, for the sign-ups page.
create table if not exists public.workshop_emails (
  id           uuid primary key default gen_random_uuid(),
  workshop_id  uuid not null references public.workshops (id) on delete cascade,
  kind         text not null default 'broadcast',   -- broadcast | announce | reminder | cancelled
  subject      text not null,
  recipients   int  not null default 0,
  sent_at      timestamptz not null default now(),
  sent_by      text
);
create index if not exists workshop_emails_ws_idx on public.workshop_emails (workshop_id, sent_at desc);
alter table public.workshop_emails enable row level security;

-- ---------------------------------------------------------------------------
-- 2. Hosts are the admin's Team: add the colour and the email
-- ---------------------------------------------------------------------------
alter table public.hosts add column if not exists color text not null default '#B9AAFF';
alter table public.hosts add column if not exists email text;
alter table public.hosts add column if not exists photo_key text;   -- built-in photo set: /c/teachers/stamps/<key>-wide.webp
create unique index if not exists hosts_email_idx on public.hosts (lower(email)) where email is not null;

-- ---------------------------------------------------------------------------
-- 3. Profiles: the sign-up answers and the announcement switch
-- ---------------------------------------------------------------------------
alter table public.profiles add column if not exists occupation           text;   -- Student | Fresher | Working professional
alter table public.profiles add column if not exists notify_new_workshops boolean not null default false;
alter table public.profiles add column if not exists last_whatsapp        text;

alter table public.profiles drop constraint if exists profiles_occupation_check;
alter table public.profiles
  add constraint profiles_occupation_check
  check (occupation is null or occupation in ('Student', 'Fresher', 'Working professional'));

-- A member may change their own switch and answers (RLS already limits them to their row).
grant update (name, occupation, organisation, notify_new_workshops, last_whatsapp) on public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- 4. Enrollments: keep the row when an account is deleted, record cancellations
-- ---------------------------------------------------------------------------
alter table public.enrollments add column if not exists cancelled_at timestamptz;
alter table public.enrollments add column if not exists account_deleted boolean not null default false;

alter table public.enrollments alter column user_id  drop not null;
alter table public.enrollments alter column name     drop not null;
alter table public.enrollments alter column email    drop not null;
alter table public.enrollments alter column whatsapp drop not null;

alter table public.enrollments drop constraint if exists enrollments_user_id_fkey;
alter table public.enrollments
  add constraint enrollments_user_id_fkey
  foreign key (user_id) references auth.users (id) on delete set null;

-- A workshop made in the admin has no workshop_seats row; capacity lives on workshops now.
alter table public.enrollments drop constraint if exists enrollments_workshop_slug_fkey;

-- Blank the person out when their account goes, so the list keeps the count only.
create or replace function public.anonymise_enrollments()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.enrollments
     set name = null, email = null, whatsapp = null, user_email = null, account_deleted = true
   where user_id = old.id;
  return old;
end;
$$;
drop trigger if exists on_auth_user_deleted on auth.users;
create trigger on_auth_user_deleted before delete on auth.users
  for each row execute function public.anonymise_enrollments();

-- ---------------------------------------------------------------------------
-- 5. Saving and cancelling a spot
--    One transaction with the workshop row locked, so the last spot goes once.
-- ---------------------------------------------------------------------------
create or replace function public.take_spot(p_slug text, p_whatsapp text)
returns public.enrollments
language plpgsql security definer set search_path = public as $$
declare
  v_user  uuid := auth.uid();
  v_ws    public.workshops;
  v_taken int;
  v_seed  int := 0;
  v_row   public.enrollments;
  v_name  text;
  v_email text;
begin
  if v_user is null then raise exception 'Not authenticated' using errcode = '28000'; end if;
  if coalesce(btrim(p_whatsapp), '') = '' then raise exception 'whatsapp required' using errcode = '22023'; end if;

  select * into v_ws from public.workshops where slug = p_slug for update;
  if not found or v_ws.status <> 'active' then raise exception 'not open' using errcode = 'P0001'; end if;
  if v_ws.date_time is not null and v_ws.date_time + make_interval(mins => v_ws.duration_mins) < now() then
    raise exception 'not open' using errcode = 'P0001';
  end if;

  select u.email, coalesce(p.name, u.raw_user_meta_data->>'name', u.raw_user_meta_data->>'full_name', u.email)
    into v_email, v_name
  from auth.users u left join public.profiles p on p.id = u.id
  where u.id = v_user;

  select * into v_row from public.enrollments where user_id = v_user and workshop_slug = p_slug;
  if found then
    if v_row.status in ('REGISTERED', 'ATTENDED') then
      update public.enrollments set whatsapp = btrim(p_whatsapp) where id = v_row.id returning * into v_row;
      update public.profiles set last_whatsapp = btrim(p_whatsapp) where id = v_user;
      return v_row;
    end if;
    if v_row.status = 'REJECTED' or v_row.removed_by is not null then
      raise exception 'declined' using errcode = 'P0002';
    end if;
  end if;

  select coalesce(seeded_enrollments, 0) into v_seed from public.workshop_seats where slug = p_slug;
  select count(*) into v_taken from public.enrollments
   where workshop_slug = p_slug and status in ('REGISTERED', 'ATTENDED');
  if coalesce(v_seed, 0) + v_taken >= v_ws.capacity then
    raise exception 'full' using errcode = 'P0003';
  end if;

  if v_row.id is not null then
    update public.enrollments
       set status = 'REGISTERED', whatsapp = btrim(p_whatsapp), name = v_name, email = v_email,
           cancelled_at = null, updated_at = now()
     where id = v_row.id
    returning * into v_row;
  else
    insert into public.enrollments (user_id, workshop_slug, status, name, email, whatsapp, user_email)
    values (v_user, p_slug, 'REGISTERED', v_name, v_email, btrim(p_whatsapp), v_email)
    returning * into v_row;
  end if;

  update public.profiles set last_whatsapp = btrim(p_whatsapp) where id = v_user;
  return v_row;
end;
$$;

-- Cancelling keeps the row (the admin's Cancelled tab), and the spot goes back.
create or replace function public.cancel_enrollment(p_slug text)
returns boolean
language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid();
  v_hit  int;
begin
  if v_user is null then raise exception 'Not authenticated' using errcode = '28000'; end if;
  update public.enrollments
     set status = 'CANCELLED', cancelled_at = now(), removed_by = null, removed_at = null
   where user_id = v_user and workshop_slug = p_slug and status in ('REGISTERED', 'WAITLISTED');
  get diagnostics v_hit = row_count;
  return v_hit > 0;
end;
$$;

-- Spots taken, per workshop. Public: counts only.
create or replace function public.workshop_spots()
returns table (slug text, capacity int, taken int)
language sql security definer set search_path = public stable as $$
  select w.slug, w.capacity,
         (coalesce(max(ws.seeded_enrollments), 0)
          + count(e.id) filter (where e.status in ('REGISTERED', 'ATTENDED')))::int
  from public.workshops w
  left join public.workshop_seats ws on ws.slug = w.slug
  left join public.enrollments e on e.workshop_slug = w.slug
  group by w.slug, w.capacity;
$$;

revoke all on function public.take_spot(text, text) from public;
grant execute on function public.take_spot(text, text) to authenticated;
grant execute on function public.cancel_enrollment(text) to authenticated;
grant execute on function public.workshop_spots() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 6. Who can open admin (Settings). Server-only: RLS on, no policies.
--    While this table is empty the app falls back to ADMIN_EMAILS, and the
--    first admin to open Settings copies that list in.
-- ---------------------------------------------------------------------------
create table if not exists public.admins (
  email     text primary key check (email = lower(btrim(email))),
  added_at  timestamptz not null default now(),
  added_by  text
);
alter table public.admins enable row level security;

-- ---------------------------------------------------------------------------
-- 7. Site settings (the WhatsApp group link). Readable by everyone, written by the server.
-- ---------------------------------------------------------------------------
create table if not exists public.site_settings (
  key         text primary key,
  value       text,
  updated_at  timestamptz not null default now(),
  updated_by  text
);
alter table public.site_settings enable row level security;
drop policy if exists "site settings readable" on public.site_settings;
create policy "site settings readable" on public.site_settings for select using (true);
grant select on public.site_settings to anon, authenticated;

insert into public.site_settings (key, value)
values ('whatsapp_group', 'https://chat.whatsapp.com/DTkop0ZD0FH8oAEpVsFTIP')
on conflict (key) do nothing;

-- ---------------------------------------------------------------------------
-- 8. Sign-in: is there an account for this email, and how does it sign in?
--    The chat sign-in asks this to say "Welcome back" or "You're new here".
--    Server only (service role): the app rate-limits it and returns nothing else.
-- ---------------------------------------------------------------------------
create or replace function public.account_kind(p_email text)
returns text
language sql security definer set search_path = public, auth stable as $$
  select case
    when u.id is null then 'none'
    when exists (select 1 from auth.identities i where i.user_id = u.id and i.provider = 'email') then 'email'
    when exists (select 1 from auth.identities i where i.user_id = u.id and i.provider = 'google') then 'google'
    else 'email'
  end
  from (select 1) one
  left join auth.users u on lower(u.email) = lower(btrim(p_email));
$$;
revoke all on function public.account_kind(text) from public, anon, authenticated;
grant execute on function public.account_kind(text) to service_role;

-- New accounts carry the sign-up answers in their metadata: copy them to the profile.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, name, role, avatar_url, occupation, organisation)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'name', new.raw_user_meta_data->>'full_name'),
    new.raw_user_meta_data->>'role',
    new.raw_user_meta_data->>'avatar_url',
    nullif(new.raw_user_meta_data->>'occupation', ''),
    nullif(new.raw_user_meta_data->>'organisation', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;
