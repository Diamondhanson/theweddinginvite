/**
 * Shared guest helpers + a SAMPLE list.
 * Real guests live in the Supabase `guests` table and are created from /admin.
 * The sample list below is only used when Supabase isn't configured (local dev).
 *
 *   /?code=jean-paul-mbarga          → matches `slug`
 *   /?guest=Jean-Paul+Mbarga         → slugified, then matched
 *   /?guest=Someone+Not+Listed       → greets them by name, uses `unlistedMaxGuests`
 *   /                                → open form (no personalisation)
 */
export interface Guest {
  /** URL-safe id: lowercase, hyphenated. Use it as the personal-invite `?code=` */
  slug: string;
  name: string;
  /** Max party size INCLUDING the guest. 1 = no plus-one. */
  maxGuests: number;
  /** Optional — prefilled into the RSVP form */
  phone?: string;
  side?: "groom" | "bride" | "both";
}

export const guests: Guest[] = [
  { slug: "jean-paul-mbarga", name: "Jean-Paul Mbarga", maxGuests: 2, side: "groom" },
  { slug: "aunty-rose-fonkou", name: "Aunty Rose Fonkou", maxGuests: 3, side: "bride" },
  { slug: "dr-esther-ndongo", name: "Dr. Esther Ndongo", maxGuests: 1, side: "both" },
  { slug: "the-tabi-family", name: "The Tabi Family", maxGuests: 5, side: "groom" },
  { slug: "chief-amadou-njoya", name: "Chief Amadou Njoya", maxGuests: 2, side: "bride" },
];

export function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function findGuestBySlug(slug: string): Guest | undefined {
  const s = slugify(slug);
  return guests.find((g) => g.slug === s);
}

export interface ResolvedGuest {
  name: string;
  /** slug when matched against the list */
  code?: string;
  maxGuests: number;
  phone?: string;
  /** true when matched on the guest list */
  listed: boolean;
}
