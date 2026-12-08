-- Each invite is tied to the WhatsApp number it was sent to.
-- Phones are stored as digits only in international format, e.g. 237670151973.
alter table public.guests add column if not exists phone text;
create unique index if not exists guests_phone_key on public.guests (phone);

alter table public.rsvps add column if not exists phone text;

-- One confirmation per invite (and therefore per number)
create unique index if not exists rsvps_guest_id_key on public.rsvps (guest_id);
