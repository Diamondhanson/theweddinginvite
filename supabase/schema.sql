-- Diamond & Gold 2027 — database schema
-- Run once in the Supabase SQL editor. Safe to re-run.
-- All access goes through the Next.js server with the secret key,
-- so RLS is enabled with NO public policies (anon/publishable key can't read or write).

create table if not exists public.guests (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique,          -- used in the invite link: /?code=<slug>
  name        text not null,                 -- shown on the invitation
  max_guests  int  not null default 1 check (max_guests between 1 and 20),
  phone       text unique,                   -- WhatsApp number the invite was sent to (digits, e.g. 237670151973)
  created_at  timestamptz not null default now()
);

create table if not exists public.rsvps (
  id           uuid primary key default gen_random_uuid(),
  guest_id     uuid references public.guests(id) on delete set null,
  guest_code   text,                          -- slug of the personal link, if any
  full_name    text not null,
  guest_count  int  not null default 1 check (guest_count between 1 and 20),
  note         text,
  phone        text,
  pass_code    text not null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create unique index if not exists rsvps_guest_id_key on public.rsvps (guest_id);  -- one confirmation per invite
create index if not exists rsvps_guest_code_idx on public.rsvps (guest_code);

alter table public.guests enable row level security;
alter table public.rsvps  enable row level security;
