import React from 'react';
import Link from 'next/link';
import { getServerSupabase } from '@/lib/supabase-server';
import { calculateLeaderboard, type RawTeamScore } from '@competition/core';
import { Podium } from '@/components/leaderboard/podium';
import { RankingTable } from '@/components/leaderboard/ranking-table';
import { Button } from '@competition/ui';
import { Trophy, Award, Lock, ArrowLeft, Clock } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function PublicLeaderboardPage() {
  const supabase = await getServerSupabase();

  // 1. Fetch active competition
  const { data: competitions } = await supabase
    .from('competitions')
    .select('id, name')
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(1);

  const competition = competitions && competitions.length > 0 ? competitions[0] : null;

  if (!competition) {
    return (
      <div className="container mx-auto max-w-4xl px-4 py-16 text-center space-y-4">
        <Trophy className="h-12 w-12 text-muted-foreground mx-auto" />
        <h1 className="text-2xl font-bold tracking-tight">No Active Competition</h1>
        <p className="text-sm text-muted-foreground">
          There is currently no active competition open for viewing.
        </p>
      </div>
    );
  }

  // 2. Fetch competition settings
  const { data: settings } = await supabase
    .from('competition_settings')
    .select('leaderboard_enabled, winner_count, show_scores, show_ranking, show_team_members')
    .eq('competition_id', competition.id)
    .single();

  const leaderboardEnabled = settings?.leaderboard_enabled ?? true;
  const winnerCount = settings?.winner_count ?? 3;
  const showScores = settings?.show_scores ?? true;
  const showRanking = settings?.show_ranking ?? true;
  const showTeamMembers = settings?.show_team_members ?? true;

  // 3. Check master switch
  if (!leaderboardEnabled) {
    return (
      <div className="container mx-auto max-w-2xl px-4 py-20 text-center space-y-5">
        <div className="h-16 w-16 rounded-2xl bg-muted/60 text-muted-foreground flex items-center justify-center mx-auto shadow-inner">
          <Lock className="h-8 w-8" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Leaderboard Currently Closed
          </h1>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            Official evaluations are currently underway or results have not yet been published by the competition committee.
          </p>
        </div>
        <div className="pt-2">
          <Button variant="outline" size="sm" asChild className="gap-1.5">
            <Link href="/">
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Return to Home</span>
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  // 4. Fetch confirmed teams
  const { data: rawTeams } = await supabase
    .from('teams')
    .select('id, name')
    .eq('competition_id', competition.id)
    .eq('status', 'confirmed');

  const teams = rawTeams || [];
  const teamIds = teams.map((t) => t.id);
  const teamMap = new Map(teams.map((t) => [t.id, t.name]));

  // 5. Fetch team members (if enabled)
  const memberMap = new Map<string, Array<{ fullName: string; roleTitle: string | null }>>();
  if (showTeamMembers && teamIds.length > 0) {
    const { data: members } = await supabase
      .from('team_members')
      .select('team_id, full_name, role_title')
      .in('team_id', teamIds)
      .order('created_at', { ascending: true });

    if (members) {
      for (const m of members) {
        const list = memberMap.get(m.team_id) || [];
        list.push({ fullName: m.full_name, roleTitle: m.role_title });
        memberMap.set(m.team_id, list);
      }
    }
  }

  // 6. Fetch criteria
  const { data: rawCriteria } = await supabase
    .from('score_criteria')
    .select('id, name, weight, max_score, description')
    .eq('competition_id', competition.id)
    .order('display_order', { ascending: true });

  const criteria = rawCriteria || [];
  const criteriaMap = new Map(criteria.map((c) => [c.id, c.weight]));

  // 7. Fetch scores
  let rawScores: Array<{ team_id: string; criteria_id: string; score: number }> = [];
  if (teamIds.length > 0 && criteria.length > 0) {
    const { data: scores } = await supabase
      .from('scores')
      .select('team_id, criteria_id, score')
      .in('team_id', teamIds);

    if (scores) {
      rawScores = scores;
    }
  }

  // 8. Calculate leaderboard
  const rawTeamScores: RawTeamScore[] = rawScores.map((s) => ({
    teamId: s.team_id,
    teamName: teamMap.get(s.team_id) || 'Unknown Team',
    criteriaId: s.criteria_id,
    score: s.score,
    weight: criteriaMap.get(s.criteria_id) ?? 1,
    members: memberMap.get(s.team_id),
  }));

  // Calculate ranks
  const computedLeaderboard = calculateLeaderboard(rawTeamScores, winnerCount);

  // Append confirmed teams with zero evaluations to the bottom
  const scoredTeamIds = new Set(computedLeaderboard.map((e) => e.teamId));
  const unscoredTeams = teams
    .filter((t) => !scoredTeamIds.has(t.id))
    .map((t) => ({
      rank: computedLeaderboard.length + 1,
      teamId: t.id,
      teamName: t.name,
      totalScore: 0,
      criteriaScores: {},
      members: memberMap.get(t.id),
      isWinner: false,
    }));

  const fullLeaderboard = [...computedLeaderboard, ...unscoredTeams];

  // 9. CRITICAL DATA LEAK PREVENTION:
  // If showScores is false, scrub score numbers before passing to client components.
  const sanitizedLeaderboard = fullLeaderboard.map((entry) => ({
    ...entry,
    totalScore: showScores ? entry.totalScore : 0,
    criteriaScores: showScores ? entry.criteriaScores : {},
    members: showTeamMembers ? entry.members : undefined,
  }));

  const winners = sanitizedLeaderboard.filter((e) => e.isWinner);

  // If no scores exist yet
  const hasAnyEvaluations = rawScores.length > 0;

  return (
    <div className="container mx-auto max-w-5xl px-4 py-8 sm:py-12 space-y-10">
      {/* Header */}
      <div className="text-center space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold">
          <Trophy className="h-3.5 w-3.5" />
          <span>Official Competition Results</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
          {competition.name} Leaderboard
        </h1>
        <p className="text-sm text-muted-foreground max-w-lg mx-auto">
          Honoring outstanding innovation, technical execution, and project excellence.
        </p>
      </div>

      {!hasAnyEvaluations ? (
        <div className="p-12 text-center rounded-2xl border border-dashed bg-card space-y-4 max-w-md mx-auto">
          <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center mx-auto text-muted-foreground">
            <Clock className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <h3 className="font-bold text-base text-foreground">Evaluations in Progress</h3>
            <p className="text-xs text-muted-foreground">
              Teams are currently submitting deliverables and the judging panel is reviewing submissions. Standings will appear once initial scores are submitted.
            </p>
          </div>
        </div>
      ) : (
        <>
          {/* Adaptive Podium */}
          <Podium
            winners={winners}
            winnerCount={winnerCount}
            showScores={showScores}
            showRanking={showRanking}
            showTeamMembers={showTeamMembers}
            criteria={showScores ? criteria : []}
          />

          {/* Ranking Table for all teams */}
          <div className="space-y-4 pt-4">
            <div className="flex items-center gap-2 border-b pb-2">
              <Award className="h-4 w-4 text-primary" />
              <h2 className="text-base font-bold text-foreground">
                All Ranked Teams
              </h2>
            </div>

            <RankingTable
              entries={sanitizedLeaderboard}
              showScores={showScores}
              showRanking={showRanking}
              showTeamMembers={showTeamMembers}
              criteria={showScores ? criteria : []}
            />
          </div>
        </>
      )}
    </div>
  );
}
