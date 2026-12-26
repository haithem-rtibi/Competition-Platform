import React from 'react';
import Link from 'next/link';
import { getServerSupabase } from '@/lib/supabase-server';
import { ScoringMatrix } from '@/components/leaderboard/scoring-matrix';
import { Button } from '@competition/ui';
import { Award, Sliders, Trophy, ExternalLink, Settings } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AdminScoresPage() {
  const supabase = await getServerSupabase();

  // 1. Authenticate user & check admin or judge role
  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) return null;

  const { data: roles } = await supabase
    .from('competition_roles')
    .select('competition_id, role')
    .eq('user_id', authData.user.id)
    .in('role', ['admin', 'judge']);

  if (!roles || roles.length === 0) return null;
  const competitionId = roles[0].competition_id;
  const userRole = roles[0].role;

  // 2. Fetch confirmed teams for this competition
  const { data: rawTeams } = await supabase
    .from('teams')
    .select('id, name')
    .eq('competition_id', competitionId)
    .eq('status', 'confirmed')
    .order('name', { ascending: true });

  const teams = rawTeams || [];
  const teamIds = teams.map((t) => t.id);

  // 3. Fetch criteria for this competition
  const { data: rawCriteria } = await supabase
    .from('score_criteria')
    .select('id, name, weight, max_score, description, display_order')
    .eq('competition_id', competitionId)
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: true });

  const criteria = rawCriteria || [];

  // 4. Fetch existing scores for these teams
  let existingScores: Array<{
    team_id: string;
    criteria_id: string;
    score: number;
    notes: string | null;
    judge_id: string;
  }> = [];

  if (teamIds.length > 0) {
    const { data: scores } = await supabase
      .from('scores')
      .select('team_id, criteria_id, score, notes, judge_id')
      .in('team_id', teamIds);

    if (scores) {
      existingScores = scores;
    }
  }

  return (
    <div className="space-y-6 max-w-full">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
            <Award className="h-4 w-4" />
            <span>Evaluation & Scoring Matrix</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Team Evaluations
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Evaluate confirmed teams across weighted scoring criteria with atomic audit logging.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {userRole === 'admin' && (
            <>
              <Button variant="outline" size="sm" asChild className="gap-1.5 text-xs">
                <Link href="/admin/scores/criteria">
                  <Sliders className="h-3.5 w-3.5" />
                  <span>Manage Criteria</span>
                </Link>
              </Button>
              <Button variant="outline" size="sm" asChild className="gap-1.5 text-xs">
                <Link href="/admin/leaderboard">
                  <Settings className="h-3.5 w-3.5" />
                  <span>Leaderboard Settings</span>
                </Link>
              </Button>
            </>
          )}
          <Button size="sm" asChild className="gap-1.5 text-xs">
            <Link href="/leaderboard" target="_blank">
              <Trophy className="h-3.5 w-3.5" />
              <span>Public Leaderboard</span>
              <ExternalLink className="h-3 w-3 opacity-70" />
            </Link>
          </Button>
        </div>
      </div>

      {/* Interactive Scoring Matrix */}
      <ScoringMatrix
        teams={teams}
        criteria={criteria}
        existingScores={existingScores}
        currentUserId={authData.user.id}
      />
    </div>
  );
}
