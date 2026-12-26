import React from 'react';
import { getServerSupabase } from '@/lib/supabase-server';
import { CmsLandingForm } from '@/components/admin/cms-landing-form';
import type { CmsLandingContent } from '@competition/core';
import { FileText } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AdminCmsLandingPage() {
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

  const { data: page } = await supabase
    .from('cms_pages')
    .select('content')
    .eq('competition_id', competitionId)
    .eq('page_key', 'landing')
    .maybeSingle();

  const content = ((page?.content as Record<string, unknown>) || {}) as CmsLandingContent;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="space-y-1 border-b pb-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
          <FileText className="h-4 w-4" />
          <span>Dynamic CMS</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
          Landing Page Content
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Update the public landing page hero, description, and sections in real time without deploying code.
        </p>
      </div>

      <CmsLandingForm initialContent={content} />
    </div>
  );
}
