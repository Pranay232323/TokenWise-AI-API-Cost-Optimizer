import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Placeholder Supabase client factory for future report persistence & sharing.
 * Not invoked during Day 1 (client-side localStorage persistence only).
 */
export function getSupabaseClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return null;
  }

  return createClient(url, anonKey);
}
