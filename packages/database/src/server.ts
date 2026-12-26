import { createServerClient, type CookieOptions } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './types';

export type ServerSupabaseClient = SupabaseClient<Database>;

export interface CookieMethods {
  get: (name: string) => string | undefined | Promise<string | undefined>;
  set: (name: string, value: string, options: CookieOptions) => void | Promise<void>;
  remove: (name: string, options: CookieOptions) => void | Promise<void>;
}

/**
 * Creates a server-side Supabase client for Server Components, Route Handlers, and Server Actions.
 * Adapts Next.js cookies to maintain authentication state.
 */
export function createServerSupabaseClient(
  cookieMethods: CookieMethods,
  supabaseUrl?: string,
  supabaseAnonKey?: string
): SupabaseClient<Database> {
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

  return createServerClient(url, anonKey, {
    cookies: {
      get(name: string) {
        return cookieMethods.get(name);
      },
      set(name: string, value: string, options: CookieOptions) {
        cookieMethods.set(name, value, options);
      },
      remove(name: string, options: CookieOptions) {
        cookieMethods.remove(name, options);
      },
    },
  }) as unknown as SupabaseClient<Database>;
}
