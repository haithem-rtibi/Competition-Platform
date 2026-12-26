import React from 'react';
import { cookies } from 'next/headers';
import { getServerSupabase } from '@/lib/supabase-server';
import {
  AuditLogsViewer,
  type AuditLogRow,
} from '@/components/admin/audit-logs-viewer';
import { History } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function AdminSecurityAuditLogsPage() {
  const supabase = await getServerSupabase();

  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) return null;

  const { data: roles } = await supabase
    .from('competition_roles')
    .select('competition_id')
    .eq('user_id', authData.user.id)
    .eq('role', 'admin');

  if (!roles || roles.length === 0) return null;

  let competitionId = roles[0].competition_id;
  try {
    const cookieStore = await cookies();
    const cookieCompId = cookieStore.get('admin_competition_id')?.value;
    if (cookieCompId && roles.some((r) => r.competition_id === cookieCompId)) {
      competitionId = cookieCompId;
    }
  } catch {
    // Ignore when running outside request context
  }

  // Fetch audit logs
  const { data: rawLogs } = await supabase
    .from('audit_logs')
    .select('id, actor_id, action, entity, entity_id, old_value, new_value, created_at')
    .eq('competition_id', competitionId)
    .order('created_at', { ascending: false })
    .limit(300);

  const actorIds = Array.from(
    new Set((rawLogs || []).map((l) => l.actor_id).filter(Boolean))
  ) as string[];

  let actorMap: Record<string, string> = {};
  if (actorIds.length > 0) {
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, email')
      .in('id', actorIds);

    if (profiles) {
      profiles.forEach((p) => {
        actorMap[p.id] = p.email;
      });
    }
  }

  const logs: AuditLogRow[] = (rawLogs || []).map((l) => ({
    id: l.id,
    actorId: l.actor_id,
    actorEmail: l.actor_id ? actorMap[l.actor_id] : undefined,
    action: l.action,
    entity: l.entity,
    entityId: l.entity_id,
    oldValue: (l.old_value as Record<string, unknown>) || null,
    newValue: (l.new_value as Record<string, unknown>) || null,
    createdAt: l.created_at,
  }));

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="space-y-1 border-b pb-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
          <History className="h-4 w-4" />
          <span>Security & Compliance</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
          Immutable Audit Logs
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Traceable records of all administrative actions, roster transfers, registration confirmations, and setting mutations.
        </p>
      </div>

      <AuditLogsViewer logs={logs} competitionId={competitionId} />
    </div>
  );
}
