import type { Metadata } from "next";
import { Suspense } from "react";
import { Monogram } from "@/components/art/Monogram";
import { ToghuBand } from "@/components/art/Dividers";
import { getBaseUrl, isAdmin, isAdminConfigured } from "@/lib/admin-auth";
import { getSupabase, isSupabaseConfigured, type GuestRow, type RsvpRow } from "@/lib/supabase";
import { Dashboard, type DashboardGuest, type OpenRsvp } from "./Dashboard";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = {
  title: "Guest Links — Diamond & Gold 2027",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <div className="min-h-dvh bg-powder">
      <header className="bg-lattice-dark bg-navy text-center text-pearl">
        <ToghuBand />
        <div className="px-6 py-6">
          <Monogram className="mx-auto w-24" />
          <p className="mt-2 text-[0.7rem] font-semibold uppercase tracking-[0.35em] text-gold-light">
            Guest Links Dashboard
          </p>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
        <Suspense fallback={<p className="text-center text-navy/60">Loading…</p>}>
          <AdminGate />
        </Suspense>
      </main>
    </div>
  );
}

async function AdminGate() {
  if (!isAdminConfigured()) {
    return <Notice>Set the <code>ADMIN_PASSWORD</code> environment variable to enable this page.</Notice>;
  }
  if (!(await isAdmin())) return <LoginForm />;
  if (!isSupabaseConfigured()) {
    return (
      <Notice>
        Supabase isn&apos;t connected yet. Set <code>SUPABASE_URL</code> and <code>SUPABASE_SECRET_KEY</code>, then
        restart the server.
      </Notice>
    );
  }

  const db = getSupabase();
  const [guestsRes, rsvpsRes, baseUrl] = await Promise.all([
    db.from("guests").select("*").order("created_at", { ascending: false }),
    db.from("rsvps").select("*").order("updated_at", { ascending: false }),
    getBaseUrl(),
  ]);
  if (guestsRes.error || rsvpsRes.error) {
    return <Notice>Couldn&apos;t load data: {guestsRes.error?.message ?? rsvpsRes.error?.message}</Notice>;
  }

  const rsvps = (rsvpsRes.data ?? []) as RsvpRow[];
  const byGuest = new Map(rsvps.filter((r) => r.guest_id).map((r) => [r.guest_id!, r]));

  const guests: DashboardGuest[] = ((guestsRes.data ?? []) as GuestRow[]).map((g) => {
    const r = byGuest.get(g.id);
    return {
      id: g.id,
      name: g.name,
      slug: g.slug,
      phone: g.phone,
      maxGuests: g.max_guests,
      url: `${baseUrl}/?code=${encodeURIComponent(g.slug)}`,
      rsvp: r ? { fullName: r.full_name, guestCount: r.guest_count, note: r.note, passCode: r.pass_code } : null,
    };
  });

  const openRsvps: OpenRsvp[] = rsvps
    .filter((r) => !r.guest_id)
    .map((r) => ({ id: r.id, fullName: r.full_name, guestCount: r.guest_count, note: r.note, passCode: r.pass_code }));

  return <Dashboard guests={guests} openRsvps={openRsvps} />;
}

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-md rounded-2xl border border-caramel/40 bg-pearl p-6 text-center text-navy/80">
      {children}
    </div>
  );
}
