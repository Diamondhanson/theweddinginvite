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
  | { ok: true; created: CreatedLink[]; problems: { index: number; reason: string }[] }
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

/**
 * Creates one personal link per guest. Every guest must have a name and the
 * WhatsApp number the invite will be sent to; each number can be used only once.
 * Rows that can't be created come back in `problems` with their index and a reason.
 */
export async function createGuests(input: {
  guests: { name: string; phone: string; maxGuests: number }[];
}): Promise<CreateGuestsResult> {
  try {
    await requireAdmin();
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }

  const list = Array.isArray(input.guests) ? input.guests : [];
  if (list.length === 0) return { ok: false, error: "Add at least one guest with a name and WhatsApp number." };
  if (list.length > 300) return { ok: false, error: "Please add at most 300 guests at a time." };

  const db = getSupabase();
  const { data: existing, error: readError } = await db.from("guests").select("slug, phone, name");
  if (readError) return { ok: false, error: readError.message };
  const takenSlugs = new Set((existing ?? []).map((r) => r.slug as string));
  const phoneOwner = new Map(
    (existing ?? []).filter((r) => r.phone).map((r) => [r.phone as string, r.name as string]),
  );

  const problems: { index: number; reason: string }[] = [];
  const rows: { name: string; slug: string; phone: string; max_guests: number }[] = [];
  list.forEach((g, index) => {
    const name = String(g?.name ?? "").replace(/\s+/g, " ").trim().slice(0, 80);
    if (name.length < 2) return problems.push({ index, reason: "Enter a name" });
    const phone = normalizePhone(String(g?.phone ?? ""));
    if (!phone) return problems.push({ index, reason: "Enter a valid WhatsApp number" });
    if (phoneOwner.has(phone)) {
      return problems.push({ index, reason: `This number is already used for ${phoneOwner.get(phone)}` });
    }
    const base = slugify(name);
    if (!base) return problems.push({ index, reason: "The name needs at least one letter or digit" });
    let slug = base;
    for (let i = 2; takenSlugs.has(slug); i++) slug = `${base}-${i}`;
    takenSlugs.add(slug);
    phoneOwner.set(phone, name);
    const maxGuests = Math.min(Math.max(Math.round(Number(g?.maxGuests) || 1), 1), 20);
    rows.push({ name, slug, phone, max_guests: maxGuests });
  });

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
