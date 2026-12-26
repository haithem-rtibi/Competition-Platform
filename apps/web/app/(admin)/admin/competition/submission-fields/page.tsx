import React from 'react';
import { getServerSupabase } from '@/lib/supabase-server';
import {
  SettingsSubmissionFieldsManager,
  type FieldItem,
} from '@/components/admin/settings-submission-fields-manager';
import { ListPlus } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AdminCompetitionSubmissionFieldsPage() {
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

  const { data: fields } = await supabase
    .from('submission_fields')
    .select('id, name, label, field_type, required, display_order')
    .eq('competition_id', competitionId)
    .order('display_order', { ascending: true });

  const fieldItems: FieldItem[] = (fields || []).map((f) => ({
    id: f.id,
    name: f.name,
    label: f.label,
    field_type: f.field_type as FieldItem['field_type'],
    required: f.required,
    display_order: f.display_order,
  }));

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="space-y-1 border-b pb-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
          <ListPlus className="h-4 w-4" />
          <span>Deliverables Schema</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
          Custom Submission Fields
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Define dynamic deliverable fields (such as video demos, design specs, or deployed URLs) requested from team leaders upon project submission.
        </p>
      </div>

      <SettingsSubmissionFieldsManager initialFields={fieldItems} />
    </div>
  );
}
