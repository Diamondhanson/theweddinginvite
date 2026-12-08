import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Server-only Supabase client using the SECRET key.
 * Never import this from a client component — the key must stay on the server.
 * Tables (see supabase/schema.sql) have RLS on with no public policies,
 * so all reads/writes go through here.
 */

export interface GuestRow {
  id: string;
  slug: string;
  name: string;
  max_guests: number;
  /** WhatsApp number the invite was sent to, digits only (e.g. 237670151973) */
  phone: string | null;
  created_at: string;
}

export interface RsvpRow {
  id: string;
  guest_id: string | null;
  guest_code: string | null;
  full_name: string;
  guest_count: number;
  note: string | null;
  phone: string | null;
  pass_code: string;
  created_at: string;
  updated_at: string;
}

let client: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SECRET_KEY);
}

export function getSupabase(): SupabaseClient {
  if (!isSupabaseConfigured()) {
    throw new Error("Supabase is not configured. Set SUPABASE_URL and SUPABASE_SECRET_KEY.");
  }
  client ??= createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}
