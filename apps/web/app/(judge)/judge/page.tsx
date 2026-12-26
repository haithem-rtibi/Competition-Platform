import React from 'react';
import { getServerSupabase } from '@/lib/supabase-server';
import { JudgeQueueView, type ProjectQueueItem } from '@/components/judge/judge-queue-view';
import { Gavel, Clock, CheckCircle2, Shield } from 'lucide-react';
import type { ReviewMode } from '@competition/core';

export const dynamic = 'force-dynamic';

export default async function JudgeQueuePage() {
  const supabase = await getServerSupabase();

  // 1. Authenticate user & check evaluator role
  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) return null;

  const { data: roles } = await supabase
    .from('competition_roles')
    .select('competition_id, role')
    .eq('user_id', authData.user.id)
    .in('role', ['admin', 'judge']);

  if (!roles || roles.length === 0) return null;
  const competitionId = roles[0].competition_id;
  const currentUserId = authData.user.id;

  // 2. Fetch competition settings
  const { data: rawSettings } = await supabase
    .from('competition_settings')
    .select('review_mode, required_reviews_per_team, claim_lock_minutes, blind_reviewing, allow_judge_claiming')
    .eq('competition_id', competitionId)
    .single();

  const reviewMode = (rawSettings?.review_mode as ReviewMode) || 'quota_consensus';
  const requiredReviewsPerTeam = rawSettings?.required_reviews_per_team ?? 2;
  const blindReviewing = rawSettings?.blind_reviewing ?? false;
  const allowJudgeClaiming = rawSettings?.allow_judge_claiming ?? true;

  // 3. Fetch submissions for confirmed teams
  const { data: submissions } = await supabase
    .from('submissions')
    .select('id, team_id, github_url, documentation_path, submitted_at, teams(id, name, status)')
    .eq('competition_id', competitionId)
    .order('submitted_at', { ascending: false });

  const validSubmissions = (submissions || []).filter(
    (s) => s.teams && (s.teams as { status: string }).status === 'confirmed'
  );

  const teamIds = validSubmissions.map((s) => s.team_id);

  // 4. Fetch evaluation assignments
  let assignments: Array<{
    id: string;
    team_id: string;
    judge_id: string;
    status: 'claimed' | 'completed' | 'released';
    claimed_at: string;
    expires_at: string | null;
  }> = [];

  if (teamIds.length > 0) {
    const { data: rawAssignments } = await supabase
      .from('evaluation_assignments')
      .select('id, team_id, judge_id, status, claimed_at, expires_at')
      .eq('competition_id', competitionId)
      .in('team_id', teamIds);

    if (rawAssignments) {
      assignments = rawAssignments;
    }
  }

  // 5. Fetch scores submitted by current judge
  let myScores: Array<{ team_id: string; score: number }> = [];
  if (teamIds.length > 0) {
    const { data: rawScores } = await supabase
      .from('scores')
      .select('team_id, score')
      .eq('judge_id', currentUserId)
      .in('team_id', teamIds);

    if (rawScores) {
      myScores = rawScores;
    }
  }

  const now = new Date();

  // Group scores by team
  const myTotalScoresMap = new Map<string, number>();
  myScores.forEach((s) => {
    myTotalScoresMap.set(s.team_id, (myTotalScoresMap.get(s.team_id) || 0) + s.score);
  });

  // Construct project items
  const projects: ProjectQueueItem[] = validSubmissions.map((sub, index) => {
    const team = sub.teams as { id: string; name: string; status: string };
    const teamAssignments = assignments.filter((a) => a.team_id === sub.team_id);

    const myAssignment = teamAssignments.find((a) => a.judge_id === currentUserId) || null;

    // Filter active valid assignments
    const completedAssignments = teamAssignments.filter((a) => a.status === 'completed');
    const activeClaimAssignments = teamAssignments.filter(
      (a) => a.status === 'claimed' && (!a.expires_at || new Date(a.expires_at) > now)
    );

    const otherActiveClaims = activeClaimAssignments.filter((a) => a.judge_id !== currentUserId);

    let isLockedByOther = false;
    if (reviewMode === 'exclusive_claim') {
      const anyOtherActive = teamAssignments.some(
        (a) =>
          a.judge_id !== currentUserId &&
          (a.status === 'completed' || (a.status === 'claimed' && (!a.expires_at || new Date(a.expires_at) > now)))
      );
      isLockedByOther = anyOtherActive;
    } else if (reviewMode === 'quota_consensus') {
      const totalReviewsAndClaims = completedAssignments.length + otherActiveClaims.length;
      isLockedByOther = totalReviewsAndClaims >= requiredReviewsPerTeam;
    }

    const hasCompletedEvaluation = myAssignment?.status === 'completed';
    const canClaim =
      !hasCompletedEvaluation &&
      !isLockedByOther &&
      (reviewMode === 'open_review' || allowJudgeClaiming);

    // Blind masking
    const displayName = blindReviewing
      ? `Project Entry #${index + 1}`
      : team.name;

    return {
      teamId: sub.team_id,
      displayName,
      rawTeamName: team.name,
      githubUrl: sub.github_url,
      documentationPath: sub.documentation_path,
      submittedAt: sub.submitted_at,
      myAssignment: myAssignment
        ? {
            status: myAssignment.status,
            expiresAt: myAssignment.expires_at,
            claimedAt: myAssignment.claimed_at,
          }
        : null,
      completedReviewsCount: completedAssignments.length,
      activeClaimsCount: activeClaimAssignments.length,
      isLockedByOther,
      canClaim,
      myTotalScore: myTotalScoresMap.has(sub.team_id) ? myTotalScoresMap.get(sub.team_id)! : null,
    };
  });

  return (
    <div className="space-y-6">
      {/* Page Title & Stats */}
      <div className="border-b pb-5">
        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
          <Gavel className="h-6 w-6 text-primary" />
          Review Queue & Submissions Pool
        </h1>
        <p className="text-xs text-muted-foreground mt-1">
          Select projects to evaluate, lock submissions for exclusive review, and submit official scores.
        </p>
      </div>

      {/* Main Queue View */}
      <JudgeQueueView
        projects={projects}
        reviewMode={reviewMode}
        requiredReviewsPerTeam={requiredReviewsPerTeam}
        blindReviewing={blindReviewing}
        allowJudgeClaiming={allowJudgeClaiming}
      />
    </div>
  );
}
