import React from 'react';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getServerSupabase } from '@/lib/supabase-server';
import { BrandProvider } from '@/components/public/brand-provider';
import { ThemeToggle } from '@/components/public/theme-toggle';
import { Button, Badge } from '@competition/ui';
import {
  Gavel,
  Shield,
  Trophy,
  BookOpen,
  LogOut,
  ExternalLink,
  ChevronRight,
} from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function JudgeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await getServerSupabase();

  // 1. Authenticate user
  const { data: authData, error: authErr } = await supabase.auth.getUser();
  if (authErr || !authData.user) {
    redirect('/login');
  }

  // 2. Verify evaluator role ('judge' or 'admin')
  const { data: roles, error: rolesErr } = await supabase
    .from('competition_roles')
    .select('competition_id, role')
    .eq('user_id', authData.user.id)
    .in('role', ['admin', 'judge']);

  if (rolesErr || !roles || roles.length === 0) {
    // If user is a leader, redirect to leader portal
    const { data: leaderTeam } = await supabase
      .from('teams')
      .select('id')
      .eq('leader_id', authData.user.id)
      .maybeSingle();

    if (leaderTeam) {
      redirect('/leader');
    }

    redirect('/login');
  }

  const activeCompetitionId = roles[0].competition_id;
  const userRole = roles[0].role;
  const isAdmin = roles.some((r) => r.role === 'admin');

  // 3. Fetch competition details & branding
  const [{ data: competition }, { data: settings }, { data: profile }] = await Promise.all([
    supabase
      .from('competitions')
      .select('name')
      .eq('id', activeCompetitionId)
      .single(),
    supabase
      .from('competition_settings')
      .select('brand_colors, blind_reviewing')
      .eq('competition_id', activeCompetitionId)
      .single(),
    supabase
      .from('profiles')
      .select('full_name, email')
      .eq('id', authData.user.id)
      .single(),
  ]);

  const brandColors = (settings?.brand_colors as Record<string, string>) || null;
  const competitionName = competition?.name || 'Competition Judging Portal';
  const judgeName = profile?.full_name || authData.user.email?.split('@')[0] || 'Evaluator';

  return (
    <BrandProvider brandColors={brandColors}>
      <div className="min-h-screen bg-background flex flex-col">
        {/* Sleek Top Navigation Header */}
        <header className="sticky top-0 z-40 w-full border-b bg-card/90 backdrop-blur-md shadow-2xs">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
            {/* Left: Brand & Portal Badge */}
            <div className="flex items-center gap-3">
              <Link href="/judge" className="flex items-center gap-2.5 group">
                <div className="h-9 w-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-200">
                  <Gavel className="h-5 w-5" />
                </div>
                <div>
                  <span className="font-bold text-sm text-foreground tracking-tight block">
                    {competitionName}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Badge variant="outline" className="text-2xs py-0 border-primary/30 text-primary">
                      Judging Portal
                    </Badge>
                    {settings?.blind_reviewing && (
                      <Badge variant="secondary" className="text-2xs py-0 text-muted-foreground">
                        Blind Mode
                      </Badge>
                    )}
                  </div>
                </div>
              </Link>
            </div>

            {/* Middle: Links */}
            <nav className="hidden md:flex items-center gap-1">
              <Link href="/judge">
                <Button variant="ghost" size="sm" className="gap-1.5 text-xs">
                  <Gavel className="h-3.5 w-3.5" />
                  Review Queue
                </Button>
              </Link>
              <Link href="/leaderboard" target="_blank" rel="noopener noreferrer">
                <Button variant="ghost" size="sm" className="gap-1.5 text-xs text-muted-foreground hover:text-foreground">
                  <Trophy className="h-3.5 w-3.5" />
                  Leaderboard
                </Button>
              </Link>
              <Link href="/rules" target="_blank" rel="noopener noreferrer">
                <Button variant="ghost" size="sm" className="gap-1.5 text-xs text-muted-foreground hover:text-foreground">
                  <BookOpen className="h-3.5 w-3.5" />
                  Rules
                </Button>
              </Link>
              {isAdmin && (
                <Link href="/admin">
                  <Button variant="outline" size="sm" className="gap-1.5 text-xs text-primary border-primary/30 ml-2">
                    <Shield className="h-3.5 w-3.5" />
                    Admin Panel
                  </Button>
                </Link>
              )}
            </nav>

            {/* Right: User Profile, Theme & Logout */}
            <div className="flex items-center gap-3">
              <div className="hidden sm:flex flex-col text-right">
                <span className="text-xs font-semibold text-foreground leading-tight">
                  {judgeName}
                </span>
                <span className="text-2xs text-muted-foreground font-mono">
                  {userRole === 'admin' ? 'Administrator' : 'Official Judge'}
                </span>
              </div>

              <ThemeToggle />

              <form action="/api/auth/logout" method="POST">
                <Button
                  type="submit"
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:bg-destructive/10 h-8 px-2.5 gap-1.5 text-xs"
                  title="Sign out"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="hidden sm:inline">Sign Out</span>
                </Button>
              </form>
            </div>
          </div>
        </header>

        {/* Main Content Body */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {children}
        </main>
      </div>
    </BrandProvider>
  );
}
