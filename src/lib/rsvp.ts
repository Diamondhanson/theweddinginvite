/**
 * RSVP service used by the UI. Persists to Supabase via a server action.
 */
import { saveRsvp } from "@/app/actions";
import { normalizePhone } from "./phone";

/** Only guests who are attending reply, so every stored RSVP is an acceptance. */
export type Attendance = "accepts";

export interface RsvpPayload {
  fullName: string;
  /** WhatsApp number the invitation was sent to — must match the guest list */
  phone: string;
  attendance: Attendance;
  /** Total party size including the guest. */
  guestCount: number;
  /** Blessing / note for the couple */
  note: string;
  /** Slug from the guest list, when the guest came through a personal link */
  guestCode?: string;
}

export interface RsvpRecord extends RsvpPayload {
  id: string;
  /** Short human-friendly code shown on the digital gate pass */
  passCode: string;
  submittedAt: string; // ISO
}

/** One saved RSVP per invite link, so two guests sharing a phone don't overwrite each other */
/** Error carrying the form field it belongs to, so the UI can show it in the right place */
export class RsvpError extends Error {
  constructor(message: string, public field?: "fullName" | "phone") {
    super(message);
  }
}

const storageKey = (guestCode?: string) => `dg2027:rsvp:v2:${guestCode || "open"}`;

/**
 * Submit (or update) an RSVP. Saved in Supabase through the `saveRsvp` server action
 * (src/app/actions.ts); a copy is kept in localStorage so returning guests see their gate pass.
 */
export async function submitRsvp(payload: RsvpPayload): Promise<RsvpRecord> {
  const existing = await getSavedRsvp(payload.guestCode);
  const result = await saveRsvp({
    id: existing?.id,
    fullName: payload.fullName,
    phone: payload.phone,
    guestCount: payload.guestCount,
    note: payload.note,
    guestCode: payload.guestCode,
  });
  if (!result.ok) throw new RsvpError(result.error, result.field);

  const record: RsvpRecord = {
    ...payload,
    guestCount: result.guestCount,
    id: result.id,
    passCode: result.passCode,
    submittedAt: new Date().toISOString(),
  };

  try {
    localStorage.setItem(storageKey(payload.guestCode), JSON.stringify(record));
  } catch {
    /* private mode / blocked storage — the in-memory record is still returned */
  }
  return record;
}

/** Previously submitted RSVP on this device, so returning guests see their gate pass. */
export async function getSavedRsvp(guestCode?: string): Promise<RsvpRecord | null> {
  try {
    const raw = localStorage.getItem(storageKey(guestCode));
    return raw ? (JSON.parse(raw) as RsvpRecord) : null;
  } catch {
    return null;
  }
}

export async function clearSavedRsvp(guestCode?: string): Promise<void> {
  try {
    localStorage.removeItem(storageKey(guestCode));
  } catch {
    /* noop */
  }
}

/** Lightweight client-side validation shared by the form. */
export function validateRsvp(
  v: Pick<RsvpPayload, "fullName" | "phone">,
): Partial<Record<"fullName" | "phone", string>> {
  const errors: Partial<Record<"fullName" | "phone", string>> = {};
  if (v.fullName.trim().length < 2) errors.fullName = "Please enter your full name.";
  if (!normalizePhone(v.phone)) errors.phone = "Please enter the WhatsApp number your invitation was sent to.";
  return errors;
}
