import React from 'react';
import { getServerSupabase } from '@/lib/supabase-server';
import {
  CmsAnnouncementsManager,
  type AnnouncementItem,
} from '@/components/admin/cms-announcements-manager';
import { Bell } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AdminCmsAnnouncementsPage() {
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

  const { data: announcements } = await supabase
    .from('announcements')
    .select('id, title, content, priority, published, publish_date')
    .eq('competition_id', competitionId)
    .order('publish_date', { ascending: false });

  const items: AnnouncementItem[] = (announcements || []).map((a) => ({
    id: a.id,
    title: a.title,
    content: a.content,
    priority: a.priority as 'normal' | 'urgent',
    published: a.published,
    publish_date: a.publish_date,
  }));

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="space-y-1 border-b pb-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
          <Bell className="h-4 w-4" />
          <span>Broadcast Channel</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
          Competition Announcements
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Publish notices, event reminders, and urgent alerts displayed on the public landing page and team leader portal.
        </p>
      </div>

      <CmsAnnouncementsManager initialAnnouncements={items} />
    </div>
  );
}
