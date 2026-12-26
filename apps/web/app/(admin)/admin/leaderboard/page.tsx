import React from 'react';
import Link from 'next/link';
import { getServerSupabase } from '@/lib/supabase-server';
import { LeaderboardSettingsForm } from '@/components/leaderboard/leaderboard-settings-form';
import { Button } from '@competition/ui';
import { Trophy, ExternalLink, ArrowLeft } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AdminLeaderboardSettingsPage() {
  const supabase = await getServerSupabase();

  // 1. Authenticate user & verify admin role
  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) return null;

  const { data: roles } = await supabase
    .from('competition_roles')
    .select('competition_id')
    .eq('user_id', authData.user.id)
    .eq('role', 'admin');

  if (!roles || roles.length === 0) return null;
  const competitionId = roles[0].competition_id;

  // 2. Fetch competition settings
  const { data: rawSettings } = await supabase
    .from('competition_settings')
    .select('leaderboard_enabled, winner_count, show_scores, show_ranking, show_team_members')
    .eq('competition_id', competitionId)
    .single();

  const settings = {
    leaderboard_enabled: rawSettings?.leaderboard_enabled ?? true,
    winner_count: rawSettings?.winner_count ?? 3,
    show_scores: rawSettings?.show_scores ?? true,
    show_ranking: rawSettings?.show_ranking ?? true,
    show_team_members: rawSettings?.show_team_members ?? true,
  };

  return (
    <div className="space-y-6 max-w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
            <Trophy className="h-4 w-4" />
            <span>Leaderboard & Podium Controls</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Leaderboard Settings
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Configure dynamic podium winner counts (1, 3, 5, or custom) and granular public score visibility rules.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" asChild className="gap-1.5 text-xs">
            <Link href="/admin/scores">
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Scoring Matrix</span>
            </Link>
          </Button>

          <Button size="sm" asChild className="gap-1.5 text-xs">
            <Link href="/leaderboard" target="_blank">
              <Trophy className="h-3.5 w-3.5" />
              <span>Preview Live Board</span>
              <ExternalLink className="h-3 w-3 opacity-70" />
            </Link>
          </Button>
        </div>
      </div>

      {/* Settings Form */}
      <LeaderboardSettingsForm initialSettings={settings} />
    </div>
  );
}
