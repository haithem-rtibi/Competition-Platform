import { createBrowserClient } from '@supabase/ssr';
import type { Database } from './types';

/**
 * Creates a browser-side Supabase client using public environment variables.
 * Safe for client-side React components.
 */
export function createClient(
  supabaseUrl?: string,
  supabaseAnonKey?: string
) {
  const url =
    supabaseUrl ||
    (typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_SUPABASE_URL) ||
    '';
  const anonKey =
    supabaseAnonKey ||
    (typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_SUPABASE_ANON_KEY) ||
    '';

  if (!url || !anonKey) {
    throw new Error(
      'Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY environment variables.'
    );
  }

  return createBrowserClient<Database>(url, anonKey);
}
