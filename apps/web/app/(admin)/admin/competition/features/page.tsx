import React from 'react';
import { getServerSupabase } from '@/lib/supabase-server';
import {
  SettingsFeaturesManager,
  type FeatureFlagItem,
} from '@/components/admin/settings-features-manager';
import { ToggleLeft } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AdminCompetitionFeaturesPage() {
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

  const { data: settings } = await supabase
    .from('competition_settings')
    .select('leaderboard_enabled, public_teams_enabled, rules_enabled, announcements_enabled, maintenance_mode')
    .eq('competition_id', competitionId)
    .single();

  const flags: FeatureFlagItem[] = [
    {
      key: 'leaderboard',
      label: 'Public Leaderboard & Podium',
      description: 'Controls whether the live scores and rank podium are publicly visible to visitors.',
      enabled: settings?.leaderboard_enabled ?? true,
      helpId: 'leaderboard_enabled',
    },
    {
      key: 'public_teams',
      label: 'Public Teams Showcase',
      description: 'Allows anyone to browse the directory of registered teams and rosters.',
      enabled: settings?.public_teams_enabled ?? true,
      helpId: 'public_teams_enabled',
    },
    {
      key: 'rules',
      label: 'Public Rules Section',
      description: 'Publishes official guidelines, academic integrity, and code of conduct.',
      enabled: settings?.rules_enabled ?? true,
      helpId: 'rules_enabled',
    },
    {
      key: 'announcements',
      label: 'Announcements Feed',
      description: 'Enables broadcast messages and alerts across the landing page and leader portal.',
      enabled: settings?.announcements_enabled ?? true,
      helpId: 'announcements_enabled',
    },
    {
      key: 'maintenance',
      label: 'Maintenance Mode',
      description: 'Temporarily suspends public portal access while preserving admin console functionality.',
      enabled: settings?.maintenance_mode ?? false,
      helpId: 'maintenance_mode',
    },
  ];

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="space-y-1 border-b pb-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
          <ToggleLeft className="h-4 w-4" />
          <span>Runtime Switches</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
          Feature Flags
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Toggle high-level system behaviors, public visibility, and operational modes instantly without rebuilding.
        </p>
      </div>

      <SettingsFeaturesManager initialFlags={flags} />
    </div>
  );
}
