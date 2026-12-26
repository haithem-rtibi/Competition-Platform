import React from 'react';
import Link from 'next/link';
import { getServerSupabase } from '@/lib/supabase-server';
import { CriteriaManager } from '@/components/leaderboard/criteria-manager';
import { Button } from '@competition/ui';
import { Sliders, ArrowLeft, Award } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AdminCriteriaPage() {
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

  // 2. Fetch all criteria for this competition
  const { data: rawCriteria } = await supabase
    .from('score_criteria')
    .select('id, name, description, weight, max_score, display_order')
    .eq('competition_id', competitionId)
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: true });

  const criteria = rawCriteria || [];

  return (
    <div className="space-y-6 max-w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
            <Sliders className="h-4 w-4" />
            <span>Evaluation Framework</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Scoring Criteria Configuration
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Configure weighted evaluation dimensions, max scores, and criteria definitions for judges.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" asChild className="gap-1.5 text-xs">
            <Link href="/admin/scores">
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Scoring Matrix</span>
            </Link>
          </Button>
        </div>
      </div>

      {/* Criteria Manager */}
      <CriteriaManager
        initialCriteria={criteria}
        competitionId={competitionId}
      />
    </div>
  );
}
