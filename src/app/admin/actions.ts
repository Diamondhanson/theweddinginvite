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
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";

export interface CreatedLink {
  id: string;
  name: string;
  slug: string;
  maxGuests: number;
  url: string;
}

export type CreateGuestsResult =
  | { ok: true; created: CreatedLink[]; skipped: string[] }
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

/** Accepts one name or many (one per line). Returns a personal link for each. */
export async function createGuests(input: { names: string; maxGuests: number }): Promise<CreateGuestsResult> {
  try {
    await requireAdmin();
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }

  const maxGuests = Math.min(Math.max(Math.round(Number(input.maxGuests) || 1), 1), 20);
  const names = Array.from(
    new Set(
      String(input.names ?? "")
        .split(/\r?\n/)
        .map((n) => n.replace(/\s+/g, " ").trim().slice(0, 80))
        .filter((n) => n.length >= 2),
    ),
  );
  if (names.length === 0) return { ok: false, error: "Add at least one name (one per line)." };
  if (names.length > 300) return { ok: false, error: "Please add at most 300 names at a time." };

  const db = getSupabase();
  const { data: existing, error: readError } = await db.from("guests").select("slug");
  if (readError) return { ok: false, error: readError.message };
  const taken = new Set((existing ?? []).map((r) => r.slug as string));

  const skipped: string[] = [];
  const rows = names.flatMap((name) => {
    const base = slugify(name);
    if (!base) {
      skipped.push(name);
      return [];
    }
    let slug = base;
    for (let i = 2; taken.has(slug); i++) slug = `${base}-${i}`;
    taken.add(slug);
    return [{ name, slug, max_guests: maxGuests }];
  });

  if (rows.length === 0) return { ok: true, created: [], skipped };

  const { data, error } = await db.from("guests").insert(rows).select("id, name, slug, max_guests");
  if (error) return { ok: false, error: error.message };

  const base = await getBaseUrl();
  return {
    ok: true,
    skipped,
    created: (data ?? []).map((g) => ({
      id: g.id,
      name: g.name,
      slug: g.slug,
      maxGuests: g.max_guests,
      url: `${base}/?code=${encodeURIComponent(g.slug)}`,
    })),
  };
}

export async function updateGuest(input: { id: string; name: string; maxGuests: number }) {
  try {
    await requireAdmin();
  } catch (e) {
    return { ok: false as const, error: (e as Error).message };
  }
  const name = String(input.name ?? "").replace(/\s+/g, " ").trim().slice(0, 80);
  if (name.length < 2) return { ok: false as const, error: "Name is too short." };
  const maxGuests = Math.min(Math.max(Math.round(Number(input.maxGuests) || 1), 1), 20);
  const { error } = await getSupabase()
    .from("guests")
    .update({ name, max_guests: maxGuests })
    .eq("id", input.id);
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
