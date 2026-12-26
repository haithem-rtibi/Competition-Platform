import React from 'react';
import { getServerSupabase } from '../../../lib/supabase-server';
import { RulesList, type RuleItem } from '../../../components/public/rules-list';
import { BookOpen } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function RulesPage() {
  const supabase = await getServerSupabase();

  // Fetch active competition
  const { data: competitions } = await supabase
    .from('competitions')
    .select('id, name')
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(1);

  const competition = competitions && competitions.length > 0 ? competitions[0] : null;

  let publishedRules: RuleItem[] = [];

  if (competition) {
    const { data: rules } = await supabase
      .from('rules')
      .select('id, title, content, display_order')
      .eq('competition_id', competition.id)
      .eq('published', true)
      .order('display_order', { ascending: true });

    if (rules) {
      publishedRules = rules;
    }
  }

  return (
    <div className="container mx-auto max-w-4xl px-4 sm:px-6 py-12 sm:py-16 space-y-8">
      {/* Header */}
      <div className="space-y-2 border-b pb-6">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
          <BookOpen className="h-4 w-4" />
          <span>Official Guidelines</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Competition Rules</h1>
        <p className="text-base text-muted-foreground leading-relaxed">
          All participating teams must comply with the official regulations and eligibility requirements below.
        </p>
      </div>

      {/* Rules Accordion List */}
      <RulesList rules={publishedRules} />
    </div>
  );
}
