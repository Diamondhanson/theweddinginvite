import "server-only";
import { findGuestBySlug, slugify, type ResolvedGuest } from "@/data/guests";
import { weddingConfig } from "@/data/wedding-config";
import { getSupabase, isSupabaseConfigured, type GuestRow } from "./supabase";

type Params = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined) =>
  (Array.isArray(v) ? v[0] : v)?.trim() || undefined;

async function lookupSlug(slug: string): Promise<ResolvedGuest | null> {
  const s = slugify(slug);
  if (!s) return null;

  if (isSupabaseConfigured()) {
    const { data, error } = await getSupabase()
      .from("guests")
      .select("slug, name, max_guests")
      .eq("slug", s)
      .maybeSingle<Pick<GuestRow, "slug" | "name" | "max_guests">>();
    if (error) console.error("[guests] lookup failed", error.message);
    if (data) return { name: data.name, code: data.slug, maxGuests: data.max_guests, listed: true };
    return null;
  }

  // Fallback while Supabase isn't configured: the sample list in src/data/guests.ts
  const g = findGuestBySlug(s);
  return g ? { name: g.name, code: g.slug, maxGuests: g.maxGuests, listed: true } : null;
}

/**
 * Turns URL search params into a personalised guest, or `null` (→ open form).
 *  ?code=<slug>   must match a guest created in /admin
 *  ?guest=<Name>  matched to the list if possible, otherwise greets the typed name
 */
export async function resolveGuest(params: Params): Promise<ResolvedGuest | null> {
  const code = first(params.code);
  const guestParam = first(params.guest);

  if (code) {
    const g = await lookupSlug(code);
    if (g) return g;
  }

  if (guestParam) {
    const name = guestParam.replace(/\s+/g, " ").slice(0, 80);
    const g = await lookupSlug(name);
    if (g) return g;
    return { name, maxGuests: weddingConfig.rsvp.unlistedMaxGuests, listed: false };
  }

  return null;
}
