"use server";

import { randomInt } from "crypto";
import { normalizePhone } from "@/lib/phone";
import { getSupabase, isSupabaseConfigured, type GuestRow, type RsvpRow } from "@/lib/supabase";

export interface SaveRsvpInput {
  /** id of this device's previous RSVP — lets the same guest edit their reply */
  id?: string;
  fullName: string;
  phone: string;
  guestCount: number;
  note: string;
  guestCode?: string;
}

export type SaveRsvpResult =
  | { ok: true; id: string; passCode: string; guestCount: number }
  | { ok: false; error: string; field?: "fullName" | "phone" };

function makePassCode(): string {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no look-alikes
  let out = "";
  for (let i = 0; i < 5; i++) out += alphabet[randomInt(alphabet.length)];
  return `DG27-${out}`;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const NOT_INVITED =
  "Sorry, this number isn't on our guest list. If you're sure you were invited, please check the number for typing mistakes and try again — it must be the same WhatsApp number your invitation was sent to.";
const ALREADY_CONFIRMED = "This number has already confirmed attendance. Each invitation can only be confirmed once.";

/**
 * Save a confirmation. The WhatsApp number is the key:
 *  - it must belong to an invite created in /admin (otherwise: not invited)
 *  - each invite/number can confirm only once (the same device may edit its own reply)
 * The name typed by the guest is stored as-is; it doesn't have to match the invite.
 */
export async function saveRsvp(input: SaveRsvpInput): Promise<SaveRsvpResult> {
  const fullName = String(input.fullName ?? "").replace(/\s+/g, " ").trim().slice(0, 80);
  const note = String(input.note ?? "").trim().slice(0, 280);
  let guestCount = Math.round(Number(input.guestCount) || 1);
  if (fullName.length < 2) return { ok: false, field: "fullName", error: "Please enter your full name." };

  const phone = normalizePhone(input.phone);
  if (!phone) return { ok: false, field: "phone", error: "Please enter a valid WhatsApp number." };

  // Local dev without a database: behave like the old mock.
  if (!isSupabaseConfigured()) {
    return { ok: true, id: input.id ?? crypto.randomUUID(), passCode: makePassCode(), guestCount };
  }

  const db = getSupabase();

  const { data: guest, error: guestError } = await db
    .from("guests")
    .select("id, slug, max_guests")
    .eq("phone", phone)
    .maybeSingle<Pick<GuestRow, "id" | "slug" | "max_guests">>();
  if (guestError) {
    console.error("[rsvp] guest lookup failed", guestError.message);
    return { ok: false, error: "We couldn't check your invitation. Please try again." };
  }
  if (!guest) return { ok: false, field: "phone", error: NOT_INVITED };

  guestCount = Math.min(Math.max(guestCount, 1), guest.max_guests);

  const { data: existing } = await db
    .from("rsvps")
    .select("id, pass_code")
    .eq("guest_id", guest.id)
    .maybeSingle<Pick<RsvpRow, "id" | "pass_code">>();

  const row = {
    full_name: fullName,
    guest_count: guestCount,
    note: note || null,
    phone,
    guest_id: guest.id,
    guest_code: guest.slug,
    updated_at: new Date().toISOString(),
  };

  if (existing) {
    // Only the device that made the original confirmation may change it
    if (!input.id || !UUID.test(input.id) || input.id !== existing.id) {
      return { ok: false, field: "phone", error: ALREADY_CONFIRMED };
    }
    const { error } = await db.from("rsvps").update(row).eq("id", existing.id);
    if (error) {
      console.error("[rsvp] update failed", error.message);
      return { ok: false, error: "We couldn't save your reply. Please try again." };
    }
    return { ok: true, id: existing.id, passCode: existing.pass_code, guestCount };
  }

  const passCode = makePassCode();
  const { data, error } = await db
    .from("rsvps")
    .insert({ ...row, pass_code: passCode })
    .select("id")
    .single();
  if (error || !data) {
    // unique(guest_id) — someone confirmed this number a moment ago
    if (error?.code === "23505") return { ok: false, field: "phone", error: ALREADY_CONFIRMED };
    console.error("[rsvp] insert failed", error?.message);
    return { ok: false, error: "We couldn't save your reply. Please try again." };
  }
  return { ok: true, id: data.id, passCode, guestCount };
}
