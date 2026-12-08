// ============================================================================
// Payments — Razorpay orders made by the frontend.
// Run in the Supabase SQL editor. Safe to re-run.
//
//   review_passes     ₹149 each — one extra portfolio review run, beyond the
//                     daily free ones. Consumed (report_id set) when used.
//   booking_payments  the ₹1 intent charge when a 1:1 request is sent, and the
//                     ₹249 balance paid after a time is confirmed.
//
// RLS is on with no policies: only the service role (the Next.js server)
// reads or writes these. Users learn what matters from the app itself.
// ============================================================================

create table if not exists public.review_passes (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  status      text not null default 'CREATED',
  order_id    text not null unique,
  payment_id  text,
  report_id   text,
  used_at     timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table public.review_passes drop constraint if exists review_passes_status_check;
alter table public.review_passes
  add constraint review_passes_status_check
  check (status in ('CREATED', 'PAID', 'FAILED'));

create index if not exists review_passes_user_idx
  on public.review_passes (user_id, status);

create table if not exists public.booking_payments (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  booking_id  text not null,
  kind        text not null,
  status      text not null default 'CREATED',
  order_id    text not null unique,
  payment_id  text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table public.booking_payments drop constraint if exists booking_payments_kind_check;
alter table public.booking_payments
  add constraint booking_payments_kind_check
  check (kind in ('INTENT', 'BALANCE'));

alter table public.booking_payments drop constraint if exists booking_payments_status_check;
alter table public.booking_payments
  add constraint booking_payments_status_check
  check (status in ('CREATED', 'PAID', 'FAILED'));

create index if not exists booking_payments_booking_idx
  on public.booking_payments (booking_id, kind, status);

alter table public.review_passes enable row level security;
alter table public.booking_payments enable row level security;
-- No policies on purpose: with RLS on and none defined, only the service role
-- gets through.
