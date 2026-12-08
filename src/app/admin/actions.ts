"use server";

import { redirect } from "next/navigation";
import { slugify } from "@/data/guests";
import {
  endAdminSession,
  getBaseUrl,
  isAdmin,
  passwordMatches,
  startAdminSession,
} from "@/lib/admin-auth";
import { normalizePhone } from "@/lib/phone";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";

export interface CreatedLink {
  id: string;
  name: string;
  phone: string;
  slug: string;
  maxGuests: number;
  url: string;
}

export type CreateGuestsResult =
  | { ok: true; created: CreatedLink[]; problems: { line: string; reason: string }[] }
  | { ok: false; error: string };

export async function login(_prev: { error?: string } | undefined, formData: FormData) {
  const password = String(formData.get("password") ?? "");
  if (!passwordMatches(password)) return { error: "That password isn't right." };
  await startAdminSession();
  redirect("/admin");
}

export async function logout() {
  await endAdminSession();
  redirect("/admin");
}

async function requireAdmin() {
  if (!(await isAdmin())) throw new Error("Not signed in.");
  if (!isSupabaseConfigured()) throw new Error("Supabase is not configured on the server.");
}

/** Splits "Name, 677 12 34 56" (comma, tab or semicolon; or the number at the end of the line). */
function parseLine(line: string): { name: string; phoneRaw: string } {
  const cleaned = line.replace(/\s+/g, " ").trim();
  const sep = cleaned.match(/^(.*?)\s*[,;\t]\s*([^,;\t]*)$/);
  if (sep) return { name: sep[1].trim(), phoneRaw: sep[2].trim() };
  const tail = cleaned.match(/^(.*?)\s+(\+?[\d\s().-]{8,})$/);
  if (tail) return { name: tail[1].trim(), phoneRaw: tail[2].trim() };
  return { name: cleaned, phoneRaw: "" };
}

/**
 * Accepts one or many lines of "Name, WhatsApp number".
 * Each number can belong to only one invite. Returns a personal link for each new guest.
 */
export async function createGuests(input: { lines: string; maxGuests: number }): Promise<CreateGuestsResult> {
  try {
    await requireAdmin();
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }

  const maxGuests = Math.min(Math.max(Math.round(Number(input.maxGuests) || 1), 1), 20);
  const lines = String(input.lines ?? "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return { ok: false, error: "Add at least one line: Name, WhatsApp number." };
  if (lines.length > 300) return { ok: false, error: "Please add at most 300 guests at a time." };

  const db = getSupabase();
  const { data: existing, error: readError } = await db.from("guests").select("slug, phone, name");
  if (readError) return { ok: false, error: readError.message };
  const takenSlugs = new Set((existing ?? []).map((r) => r.slug as string));
  const phoneOwner = new Map(
    (existing ?? []).filter((r) => r.phone).map((r) => [r.phone as string, r.name as string]),
  );

  const problems: { line: string; reason: string }[] = [];
  const rows: { name: string; slug: string; phone: string; max_guests: number }[] = [];
  for (const line of lines) {
    const { name, phoneRaw } = parseLine(line);
    const shortName = name.slice(0, 80);
    if (shortName.length < 2) {
      problems.push({ line, reason: "missing name" });
      continue;
    }
    const phone = normalizePhone(phoneRaw);
    if (!phone) {
      problems.push({ line, reason: "missing or invalid WhatsApp number" });
      continue;
    }
    if (phoneOwner.has(phone)) {
      problems.push({ line, reason: `number already used for ${phoneOwner.get(phone)}` });
      continue;
    }
    const base = slugify(shortName);
    if (!base) {
      problems.push({ line, reason: "name needs at least one letter or digit" });
      continue;
    }
    let slug = base;
    for (let i = 2; takenSlugs.has(slug); i++) slug = `${base}-${i}`;
    takenSlugs.add(slug);
    phoneOwner.set(phone, shortName);
    rows.push({ name: shortName, slug, phone, max_guests: maxGuests });
  }

  if (rows.length === 0) return { ok: true, created: [], problems };

  const { data, error } = await db.from("guests").insert(rows).select("id, name, slug, phone, max_guests");
  if (error) {
    if (error.code === "23505") return { ok: false, error: "One of these numbers is already on the guest list." };
    return { ok: false, error: error.message };
  }

  const base = await getBaseUrl();
  return {
    ok: true,
    problems,
    created: (data ?? []).map((g) => ({
      id: g.id,
      name: g.name,
      phone: g.phone,
      slug: g.slug,
      maxGuests: g.max_guests,
      url: `${base}/?code=${encodeURIComponent(g.slug)}`,
    })),
  };
}

export async function updateGuest(input: { id: string; name: string; phone: string; maxGuests: number }) {
  try {
    await requireAdmin();
  } catch (e) {
    return { ok: false as const, error: (e as Error).message };
  }
  const name = String(input.name ?? "").replace(/\s+/g, " ").trim().slice(0, 80);
  if (name.length < 2) return { ok: false as const, error: "Name is too short." };
  const phone = normalizePhone(input.phone);
  if (!phone) return { ok: false as const, error: "Enter a valid WhatsApp number." };
  const maxGuests = Math.min(Math.max(Math.round(Number(input.maxGuests) || 1), 1), 20);
  const { error } = await getSupabase()
    .from("guests")
    .update({ name, phone, max_guests: maxGuests })
    .eq("id", input.id);
  if (error?.code === "23505") return { ok: false as const, error: "That number is already used by another invite." };
  return error ? { ok: false as const, error: error.message } : { ok: true as const };
}

export async function deleteGuest(id: string) {
  try {
    await requireAdmin();
  } catch (e) {
    return { ok: false as const, error: (e as Error).message };
  }
  const db = getSupabase();
  // Remove the invite's reply too, so it doesn't linger as an anonymous RSVP
  const { error: rsvpError } = await db.from("rsvps").delete().eq("guest_id", id);
  if (rsvpError) return { ok: false as const, error: rsvpError.message };
  const { error } = await db.from("guests").delete().eq("id", id);
  return error ? { ok: false as const, error: error.message } : { ok: true as const };
}
