import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const NEXT_PUBLIC_SUPABASE_URL = supabaseUrl ?? "";
export const NEXT_PUBLIC_SUPABASE_ANON_KEY = supabaseAnonKey ?? "";

/** True when .env.local provides real Supabase credentials. */
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

/**
 * Lazily creates a browser Supabase client. Returns null when credentials are
 * missing so the dashboard can fall back to the built-in mock data mode.
 */
export function createSupabaseClient() {
  if (!isSupabaseConfigured) return null;
  return createClient(supabaseUrl!, supabaseAnonKey!);
}

/** Singleton client used by client components (null if not configured). */
export const supabase = createSupabaseClient();