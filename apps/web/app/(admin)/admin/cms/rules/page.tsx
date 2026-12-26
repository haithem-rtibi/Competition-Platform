import React from 'react';
import { getServerSupabase } from '@/lib/supabase-server';
import {
  CmsRulesManager,
  type RuleItem,
} from '@/components/admin/cms-rules-manager';
import { BookOpen } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AdminCmsRulesPage() {
  const supabase = await getServerSupabase();

  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) return null;

  const { data: roles } = await supabase
    .from('competition_roles')
    .select('competition_id')
    .eq('user_id', authData.user.id)
    .eq('role', 'admin');

  if (!roles || roles.length === 0) return null;
  const competitionId = roles[0].competition_id;

  const { data: rules } = await supabase
    .from('rules')
    .select('id, title, content, display_order, published')
    .eq('competition_id', competitionId)
    .order('display_order', { ascending: true });

  const ruleItems: RuleItem[] = (rules || []).map((r) => ({
    id: r.id,
    title: r.title,
    content: r.content,
    display_order: r.display_order,
    published: r.published,
  }));

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="space-y-1 border-b pb-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
          <BookOpen className="h-4 w-4" />
          <span>Regulatory Handbook</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
          Competition Rules & Regulations
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Define and manage the official guidelines and eligibility requirements visible to participants and team leaders.
        </p>
      </div>

      <CmsRulesManager initialRules={ruleItems} />
    </div>
  );
}
