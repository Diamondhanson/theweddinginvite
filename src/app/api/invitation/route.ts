import type { NextRequest } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { invitationFilename, renderInvitationPdf, type InvitationCardData } from "@/lib/invitation-pdf";
import { getSupabase, isSupabaseConfigured, type GuestRow, type RsvpRow } from "@/lib/supabase";

/**
 * Personalised invitation card (PDF).
 *   /api/invitation?id=<rsvp id>      — a guest who confirmed (the id is only known to their device)
 *   /api/invitation?guest=<guest id>  — admin only: any guest on the list, confirmed or not
 * Add &view=1 to open in the browser instead of downloading.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const text = (body: string, status: number) =>
  new Response(body, { status, headers: { "content-type": "text/plain; charset=utf-8" } });

async function cardForRsvp(id: string): Promise<InvitationCardData | null> {
  const { data } = await getSupabase()
    .from("rsvps")
    .select("full_name, guest_count, pass_code")
    .eq("id", id)
    .maybeSingle<Pick<RsvpRow, "full_name" | "guest_count" | "pass_code">>();
  return data ? { name: data.full_name, guests: data.guest_count, passCode: data.pass_code } : null;
}

async function cardForGuest(guestId: string): Promise<InvitationCardData | null> {
  const db = getSupabase();
  const [{ data: guest }, { data: rsvp }] = await Promise.all([
    db.from("guests").select("name, max_guests").eq("id", guestId).maybeSingle<Pick<GuestRow, "name" | "max_guests">>(),
    db
      .from("rsvps")
      .select("guest_count, pass_code")
      .eq("guest_id", guestId)
      .maybeSingle<Pick<RsvpRow, "guest_count" | "pass_code">>(),
  ]);
  if (!guest) return null;
  // The admin's spelling of the name is used; a confirmed guest also gets their pass code.
  return rsvp
    ? { name: guest.name, guests: rsvp.guest_count, passCode: rsvp.pass_code }
    : { name: guest.name, guests: guest.max_guests };
}

export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured()) return text("Invitations are not set up yet.", 503);

  const params = request.nextUrl.searchParams;
  const rsvpId = params.get("id");
  const guestId = params.get("guest");

  let card: InvitationCardData | null = null;
  if (rsvpId && UUID.test(rsvpId)) {
    card = await cardForRsvp(rsvpId);
  } else if (guestId && UUID.test(guestId)) {
    if (!(await isAdmin())) return text("Not allowed.", 401);
    card = await cardForGuest(guestId);
  }
  if (!card) return text("Invitation not found.", 404);

  const pdf = await renderInvitationPdf(card);
  const disposition = params.get("view") ? "inline" : "attachment";
  return new Response(pdf as BodyInit, {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `${disposition}; filename="${invitationFilename(card.name)}"`,
      "cache-control": "private, no-store",
    },
  });
}
