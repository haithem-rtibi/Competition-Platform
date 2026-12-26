import React from 'react';
import { getServerSupabase } from '../../../lib/supabase-server';
import { AnnouncementsList, type AnnouncementItem } from '../../../components/public/announcements-list';
import { Bell } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AnnouncementsPage() {
  const supabase = await getServerSupabase();

  // Fetch active competition
  const { data: competitions } = await supabase
    .from('competitions')
    .select('id, name')
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(1);

  const competition = competitions && competitions.length > 0 ? competitions[0] : null;

  let timezone = 'Africa/Tunis';
  let publishedAnnouncements: AnnouncementItem[] = [];

  if (competition) {
    const [settingsRes, announcementsRes] = await Promise.all([
      supabase.from('competition_settings').select('registration_timezone').eq('competition_id', competition.id).single(),
      supabase.from('announcements').select('id, title, content, priority, publish_date').eq('competition_id', competition.id).eq('published', true).order('publish_date', { ascending: false }),
    ]);

    if (settingsRes.data?.registration_timezone) {
      timezone = settingsRes.data.registration_timezone;
    }

    if (announcementsRes.data) {
      publishedAnnouncements = announcementsRes.data.map((a) => ({
        id: a.id,
        title: a.title,
        content: a.content,
        priority: (a.priority as 'normal' | 'urgent') || 'normal',
        publish_date: a.publish_date,
      }));
    }
  }

  return (
    <div className="container mx-auto max-w-4xl px-4 sm:px-6 py-12 sm:py-16 space-y-8">
      {/* Header */}
      <div className="space-y-2 border-b pb-6">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
          <Bell className="h-4 w-4" />
          <span>Official Feed</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Announcements</h1>
        <p className="text-base text-muted-foreground leading-relaxed">
          Stay informed with the latest milestones, schedule updates, and official communications from the organizing committee.
        </p>
      </div>

      {/* Announcements Feed */}
      <AnnouncementsList announcements={publishedAnnouncements} timezone={timezone} />
    </div>
  );
}
