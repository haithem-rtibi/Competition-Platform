import { NextRequest, NextResponse } from 'next/server';
import { getServerSupabase } from '../../../../lib/supabase-server';

/**
 * Handles POST /api/auth/logout for Admin, Judge, and Leader portal sign-out forms.
 * Clears the Supabase auth session cookies and redirects with 303 See Other to /login.
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = await getServerSupabase();
    await supabase.auth.signOut();
  } catch (err) {
    console.error('Logout error:', err);
  }

  const loginUrl = new URL('/login', request.url);
  return NextResponse.redirect(loginUrl, { status: 303 });
}
