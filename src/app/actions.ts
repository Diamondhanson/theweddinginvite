"use server";

import { randomInt } from "crypto";
import { slugify } from "@/data/guests";
import { getSupabase, isSupabaseConfigured, type GuestRow, type RsvpRow } from "@/lib/supabase";

export interface SaveRsvpInput {
  /** id of a previous RSVP from this device, so re-submitting updates instead of duplicating */
  id?: string;
  fullName: string;
  guestCount: number;
  note: string;
  guestCode?: string;
}

export type SaveRsvpResult =
  | { ok: true; id: string; passCode: string; guestCount: number }
  | { ok: false; error: string };

function makePassCode(): string {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no look-alikes
  let out = "";
  for (let i = 0; i < 5; i++) out += alphabet[randomInt(alphabet.length)];
  return `DG27-${out}`;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function saveRsvp(input: SaveRsvpInput): Promise<SaveRsvpResult> {
  const fullName = String(input.fullName ?? "").replace(/\s+/g, " ").trim().slice(0, 80);
  const note = String(input.note ?? "").trim().slice(0, 280);
  let guestCount = Math.round(Number(input.guestCount) || 1);
  if (fullName.length < 2) return { ok: false, error: "Please enter your full name." };

  // Local dev without a database: behave like the old mock.
  if (!isSupabaseConfigured()) {
    return { ok: true, id: input.id ?? crypto.randomUUID(), passCode: makePassCode(), guestCount };
  }

  const db = getSupabase();

  // Personal link → attach to the guest and respect their party-size limit
  let guest: Pick<GuestRow, "id" | "slug" | "max_guests"> | null = null;
  const code = input.guestCode ? slugify(input.guestCode) : "";
  if (code) {
    const { data } = await db.from("guests").select("id, slug, max_guests").eq("slug", code).maybeSingle();
    guest = data;
  }
  const max = guest?.max_guests ?? 20;
  guestCount = Math.min(Math.max(guestCount, 1), max);

  // Find a previous RSVP to update: same device first, then same personal link
  let existing: Pick<RsvpRow, "id" | "pass_code"> | null = null;
  if (input.id && UUID.test(input.id)) {
    const { data } = await db.from("rsvps").select("id, pass_code").eq("id", input.id).maybeSingle();
    existing = data;
  }
  if (!existing && guest) {
    const { data } = await db
      .from("rsvps")
      .select("id, pass_code")
      .eq("guest_id", guest.id)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();
    existing = data;
  }

  const row = {
    full_name: fullName,
    guest_count: guestCount,
    note: note || null,
    guest_id: guest?.id ?? null,
    guest_code: guest?.slug ?? null,
    updated_at: new Date().toISOString(),
  };

  if (existing) {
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
    console.error("[rsvp] insert failed", error?.message);
    return { ok: false, error: "We couldn't save your reply. Please try again." };
  }
  return { ok: true, id: data.id, passCode, guestCount };
}
