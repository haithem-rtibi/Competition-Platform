import React from 'react';
import { getServerSupabase } from '@/lib/supabase-server';
import { CmsOrganizersManager } from '@/components/admin/cms-organizers-manager';
import type { CompetitionOrganizer } from '@competition/core';
import { Users } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AdminCmsCommitteePage() {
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

  const { data: rawOrganizers } = await supabase
    .from('competition_organizers')
    .select('*')
    .eq('competition_id', competitionId)
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: true });

  const organizers: CompetitionOrganizer[] = (rawOrganizers || []).map((o) => ({
    id: o.id,
    competitionId: o.competition_id,
    firstName: o.first_name,
    lastName: o.last_name,
    roleTitle: o.role_title,
    email: o.email,
    photoUrl: o.photo_url,
    bioMarkdown: o.bio_markdown,
    displayOrder: o.display_order,
    published: o.published,
    createdAt: o.created_at,
  }));

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="space-y-1 border-b pb-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
          <Users className="h-4 w-4" />
          <span>Dynamic CMS</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
          Organizing Team & Jury
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Showcase your committee members, jury panel, and mentors on the public landing page with Markdown-formatted CVs and bios.
        </p>
      </div>

      <CmsOrganizersManager initialOrganizers={organizers} />
    </div>
  );
}
