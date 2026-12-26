import { cookies } from 'next/headers';
import {
  createServerSupabaseClient,
  createAdminSupabaseClient,
  type ServerSupabaseClient,
} from '@competition/database';

/**
 * Creates a server-side Supabase client for Server Components, Route Handlers, and Server Actions.
 * Safely accesses and synchronizes cookies using Next.js headers.
 */
export async function getServerSupabase(): Promise<ServerSupabaseClient> {
  const cookieStore = await cookies();

  return createServerSupabaseClient({
    get(name: string) {
      return cookieStore.get(name)?.value;
    },
    set(name: string, value: string, options) {
      try {
        cookieStore.set({ name, value, ...options });
      } catch {
        // Ignored when invoked in Server Components (read-only cookie store)
      }
    },
    remove(name: string, options) {
      try {
        cookieStore.set({ name, value: '', ...options, maxAge: 0 });
      } catch {
        // Ignored when invoked in Server Components (read-only cookie store)
      }
    },
  });
}

/**
 * Returns the privileged admin Supabase client using the SERVICE ROLE key.
 * Strictly server-only: never expose to client bundles or browser execution.
 */
export function getAdminSupabase() {
  return createAdminSupabaseClient();
}
