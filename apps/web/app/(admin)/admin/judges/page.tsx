import React from 'react';
import { getServerSupabase } from '@/lib/supabase-server';
import { JudgesManager, type JudgeItem, type ReviewSettingsData } from '@/components/admin/judges-manager';
import { Gavel, ExternalLink } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@competition/ui';
import type { ReviewMode } from '@competition/core';

export const dynamic = 'force-dynamic';

export default async function AdminJudgesPage() {
  const supabase = await getServerSupabase();

  // 1. Authenticate user & verify admin role
  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) return null;

  const { data: roles } = await supabase
    .from('competition_roles')
    .select('competition_id, role')
    .eq('user_id', authData.user.id)
    .eq('role', 'admin');

  if (!roles || roles.length === 0) return null;
  const competitionId = roles[0].competition_id;

  // 2. Fetch competition settings for review workflow
  const { data: rawSettings } = await supabase
    .from('competition_settings')
    .select(
      'review_mode, required_reviews_per_team, claim_lock_minutes, blind_reviewing, allow_judge_claiming'
    )
    .eq('competition_id', competitionId)
    .maybeSingle();

  const settings: ReviewSettingsData = {
    reviewMode: (rawSettings?.review_mode as ReviewMode) || 'quota_consensus',
    requiredReviewsPerTeam: rawSettings?.required_reviews_per_team ?? 2,
    claimLockMinutes: rawSettings?.claim_lock_minutes ?? 60,
    blindReviewing: rawSettings?.blind_reviewing ?? false,
    allowJudgeClaiming: rawSettings?.allow_judge_claiming ?? true,
  };

  // 3. Fetch judges for this competition
  const { data: rawJudgeRoles } = await supabase
    .from('competition_roles')
    .select('user_id, created_at')
    .eq('competition_id', competitionId)
    .eq('role', 'judge');

  const judgeUserIds = (rawJudgeRoles || []).map((r) => r.user_id);

  // 4. Fetch profiles for these judges
  let profilesMap = new Map<string, { full_name: string; email: string; avatar_url: string | null }>();
  if (judgeUserIds.length > 0) {
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, full_name, email, avatar_url')
      .in('id', judgeUserIds);

    if (profiles) {
      profiles.forEach((p) => {
        profilesMap.set(p.id, {
          full_name: p.full_name,
          email: p.email,
          avatar_url: p.avatar_url,
        });
      });
    }
  }

  // 5. Fetch evaluation assignments stats
  const { data: assignments } = await supabase
    .from('evaluation_assignments')
    .select('judge_id, status, expires_at')
    .eq('competition_id', competitionId);

  const completedCountMap = new Map<string, number>();
  const activeClaimsMap = new Map<string, number>();
  const now = new Date();

  (assignments || []).forEach((a) => {
    if (a.status === 'completed') {
      completedCountMap.set(a.judge_id, (completedCountMap.get(a.judge_id) || 0) + 1);
    } else if (a.status === 'claimed') {
      const isExpired = a.expires_at ? new Date(a.expires_at) < now : false;
      if (!isExpired) {
        activeClaimsMap.set(a.judge_id, (activeClaimsMap.get(a.judge_id) || 0) + 1);
      }
    }
  });

  const judges: JudgeItem[] = (rawJudgeRoles || []).map((r) => {
    const prof = profilesMap.get(r.user_id);
    return {
      id: r.user_id,
      fullName: prof?.full_name || 'Unnamed Reviewer',
      email: prof?.email || 'unknown@domain.com',
      avatarUrl: prof?.avatar_url || null,
      assignedAt: r.created_at,
      completedEvaluations: completedCountMap.get(r.user_id) || 0,
      activeClaims: activeClaimsMap.get(r.user_id) || 0,
    };
  });

  // 6. Fetch total submissions and criteria counts
  const { count: totalSubmissions } = await supabase
    .from('submissions')
    .select('id', { count: 'exact', head: true })
    .eq('competition_id', competitionId);

  const { count: criteriaCount } = await supabase
    .from('score_criteria')
    .select('id', { count: 'exact', head: true })
    .eq('competition_id', competitionId);

  return (
    <div className="space-y-6 max-w-full">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
            <Gavel className="h-6 w-6 text-primary" />
            Judges & Review Workflow
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Appoint evaluators, manage referee permissions, and configure project claiming & consensus locking rules.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link href="/judge" target="_blank" rel="noopener noreferrer">
            <Button variant="outline" size="sm" className="gap-2">
              <ExternalLink className="h-4 w-4" />
              Preview Judge Portal
            </Button>
          </Link>
          <Link href="/admin/scores">
            <Button variant="outline" size="sm">
              Evaluation Matrix
            </Button>
          </Link>
        </div>
      </div>

      {/* Main Judges Manager Component */}
      <JudgesManager
        initialJudges={judges}
        settings={settings}
        totalSubmissions={totalSubmissions ?? 0}
        criteriaCount={criteriaCount ?? 0}
      />
    </div>
  );
}
