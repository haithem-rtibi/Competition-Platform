import React from 'react';
import { redirect } from 'next/navigation';
import { getServerSupabase } from '@/lib/supabase-server';
import { RulesList, type RuleItem } from '@/components/public/rules-list';
import { BookOpen, ShieldCheck } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function LeaderRulesPage() {
  const supabase = await getServerSupabase();

  // 1. Authenticate user
  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) {
    redirect('/login');
  }

  // 2. Fetch leader's team
  const { data: team } = await supabase
    .from('teams')
    .select('id, name, competition_id')
    .eq('leader_id', authData.user.id)
    .single();

  if (!team) {
    redirect('/register');
  }

  // 3. Fetch published rules for this competition
  const { data: rules } = await supabase
    .from('rules')
    .select('id, title, content, display_order')
    .eq('competition_id', team.competition_id)
    .eq('published', true)
    .order('display_order', { ascending: true });

  const publishedRules: RuleItem[] = rules || [];

  return (
    <div className="container mx-auto max-w-4xl px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      {/* Header */}
      <div className="space-y-1.5 border-b pb-6">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
          <BookOpen className="h-4 w-4" />
          <span>Rules & Guidelines</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
          Competition Handbook
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
          Official rules and submission guidelines governing team{' '}
          <span className="font-semibold text-foreground">{team.name}</span>.
        </p>
      </div>

      {/* Compliance Notice */}
      <div className="flex items-start gap-3 p-3.5 rounded-lg border bg-muted/40 text-xs text-muted-foreground">
        <ShieldCheck className="h-4 w-4 text-primary shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <span className="font-semibold text-foreground">Rule Compliance:</span> As the team leader, you are responsible for ensuring all deliverables and teammates adhere to code of conduct and academic integrity policies outlined below.
        </div>
      </div>

      {/* Rules Accordion List */}
      <RulesList rules={publishedRules} />
    </div>
  );
}
