import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';

/**
 * Creates a privileged server-only Supabase client utilizing the SERVICE ROLE key.
 * 
 * CRITICAL SECURITY RULES:
 * 1. NEVER import or call this function in client components or browser bundles.
 * 2. Use ONLY in Server Actions for strictly scoped provisioning (fn_register_team_leader)
 *    and compensation rollbacks (auth.admin.deleteUser).
 */
export function createAdminSupabaseClient(
  supabaseUrl?: string,
  serviceRoleKey?: string
) {
  const url =
    supabaseUrl ||
    (typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_SUPABASE_URL) ||
    '';
  const key =
    serviceRoleKey ||
    (typeof process !== 'undefined' && process.env?.SUPABASE_SERVICE_ROLE_KEY) ||
    '';

  if (!url || !key) {
    throw new Error(
      'Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables.'
    );
  }

  return createClient<Database>(url, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
