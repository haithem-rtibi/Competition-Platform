'use client';

import React, { useState, useMemo, useTransition } from 'react';
import { Card, Input, Badge, Button } from '@competition/ui';
import {
  Search,
  ChevronDown,
  ChevronRight,
  Terminal,
  Plus,
  Minus,
  RefreshCw,
  Download,
  Trash2,
  Shield,
  User,
  Activity,
  Layers,
  AlertTriangle,
  X,
  CheckCircle2,
} from 'lucide-react';
import { FormattedDate } from '../common/client-date';
import { purgeAuditLogsAction } from '../../lib/actions/admin';

export interface AuditLogRow {
  id: string;
  actorId: string | null;
  actorEmail?: string;
  action: string;
  entity: string;
  entityId: string;
  oldValue: Record<string, unknown> | null;
  newValue: Record<string, unknown> | null;
  createdAt: string;
}

interface AuditLogsViewerProps {
  logs: AuditLogRow[];
  competitionId?: string;
}

function renderValue(val: unknown): string {
  if (val === null || val === undefined) return 'null';
  if (typeof val === 'object') return JSON.stringify(val);
  return String(val);
}

function getLogRole(action: string): 'leader' | 'admin' | 'system' {
  if (
    action.startsWith('LEADER_') ||
    action === 'REGISTER_LEADER' ||
    action === 'ADD_MEMBER' ||
    action === 'UPDATE_MEMBER' ||
    action === 'REMOVE_MEMBER' ||
    action === 'SUBMIT_PROJECT'
  ) {
    return 'leader';
  }
  if (
    action.startsWith('PURGE_') ||
    action.includes('SYSTEM') ||
    action.includes('CRON')
  ) {
    return 'system';
  }
  return 'admin';
}

function getDiffSummaryText(
  oldVal: Record<string, unknown> | null,
  newVal: Record<string, unknown> | null
): string {
  if (!oldVal && newVal) {
    const keys = Object.keys(newVal).join(', ');
    return `Created with [${keys}]`;
  }
  if (oldVal && !newVal) {
    return 'Deleted';
  }
  if (oldVal && newVal) {
    const changes: string[] = [];
    for (const k of Object.keys(newVal)) {
      if (JSON.stringify(oldVal[k]) !== JSON.stringify(newVal[k])) {
        changes.push(k);
      }
    }
    return changes.length > 0 ? `Updated (${changes.join(', ')})` : 'No state mutation';
  }
  return 'No changes';
}

/**
 * Visual Diff Inspector highlighting added (+), removed (-), and modified (~) attributes.
 */
function VisualDiff({
  oldVal,
  newVal,
}: {
  oldVal: Record<string, unknown> | null;
  newVal: Record<string, unknown> | null;
}) {
  const diff = useMemo(() => {
    if (!oldVal && !newVal) return null;
    const oldObj = oldVal || {};
    const newObj = newVal || {};
    const allKeys = Array.from(new Set([...Object.keys(oldObj), ...Object.keys(newObj)]));

    return allKeys.map((key) => {
      const hasOld = key in oldObj;
      const hasNew = key in newObj;

      if (!hasOld && hasNew) {
        return { key, type: 'added' as const, newVal: newObj[key] };
      }
      if (hasOld && !hasNew) {
        return { key, type: 'removed' as const, oldVal: oldObj[key] };
      }
      const same = JSON.stringify(oldObj[key]) === JSON.stringify(newObj[key]);
      if (!same) {
        return {
          key,
          type: 'modified' as const,
          oldVal: oldObj[key],
          newVal: newObj[key],
        };
      }
      return { key, type: 'unchanged' as const, val: newObj[key] };
    });
  }, [oldVal, newVal]);

  if (!diff || diff.length === 0) {
    return (
      <div className="p-3 rounded-lg border bg-background text-xs text-muted-foreground italic">
        No state changes recorded.
      </div>
    );
  }

  return (
    <div className="p-3 rounded-lg border bg-background space-y-2">
      <span className="text-[10px] uppercase font-bold text-muted-foreground flex items-center gap-1">
        <RefreshCw className="h-3 w-3" />
        <span>Attribute Diff Analysis</span>
      </span>
      <div className="space-y-1 font-mono text-[11px] max-h-48 overflow-y-auto">
        {diff.map((item) => {
          if (item.type === 'added') {
            return (
              <div
                key={item.key}
                className="flex items-start gap-1.5 p-1 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              >
                <Plus className="h-3.5 w-3.5 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                <span className="font-bold">{item.key}:</span>
                <span className="truncate">{renderValue(item.newVal)}</span>
              </div>
            );
          }
          if (item.type === 'removed') {
            return (
              <div
                key={item.key}
                className="flex items-start gap-1.5 p-1 rounded bg-rose-500/10 text-rose-700 dark:text-rose-300 line-through"
              >
                <Minus className="h-3.5 w-3.5 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                <span className="font-bold">{item.key}:</span>
                <span className="truncate">{renderValue(item.oldVal)}</span>
              </div>
            );
          }
          if (item.type === 'modified') {
            return (
              <div
                key={item.key}
                className="flex flex-col gap-0.5 p-1.5 rounded bg-amber-500/10 text-amber-900 dark:text-amber-200 border border-amber-500/20"
              >
                <div className="flex items-center gap-1 font-bold text-xs text-amber-700 dark:text-amber-300">
                  <RefreshCw className="h-3 w-3" />
                  <span>{item.key}</span>
                </div>
                <div className="pl-4 flex flex-col text-[10px]">
                  <span className="text-rose-600 dark:text-rose-400 line-through">
                    - {renderValue(item.oldVal)}
                  </span>
                  <span className="text-emerald-600 dark:text-emerald-400">
                    + {renderValue(item.newVal)}
                  </span>
                </div>
              </div>
            );
          }
          return null;
        })}
      </div>
    </div>
  );
}

export function AuditLogsViewer({ logs, competitionId }: AuditLogsViewerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [actionFilter, setActionFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState<'all' | 'admin' | 'leader' | 'system'>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Purge Modal State
  const [isPurgeModalOpen, setIsPurgeModalOpen] = useState(false);
  const [purgeOlderThanDays, setPurgeOlderThanDays] = useState<number>(30);
  const [purgeConfirmed, setPurgeConfirmed] = useState(false);
  const [purgeFeedback, setPurgeFeedback] = useState<{ success: boolean; message: string } | null>(null);
  const [isPurging, startPurge] = useTransition();

  // Statistics calculation
  const stats = useMemo(() => {
    let adminCount = 0;
    let leaderCount = 0;
    let systemCount = 0;

    logs.forEach((l) => {
      const role = getLogRole(l.action);
      if (role === 'admin') adminCount++;
      else if (role === 'leader') leaderCount++;
      else systemCount++;
    });

    const total = logs.length;
    const adminPct = total > 0 ? Math.round((adminCount / total) * 100) : 0;
    const leaderPct = total > 0 ? Math.round((leaderCount / total) * 100) : 0;
    const systemPct = total > 0 ? Math.round((systemCount / total) * 100) : 0;

    return { total, adminCount, leaderCount, systemCount, adminPct, leaderPct, systemPct };
  }, [logs]);

  const distinctActions = useMemo(() => {
    const set = new Set<string>();
    for (const l of logs) {
      set.add(l.action);
    }
    return Array.from(set).sort();
  }, [logs]);

  const filteredLogs = useMemo(() => {
    return logs.filter((l) => {
      const role = getLogRole(l.action);
      if (roleFilter !== 'all' && role !== roleFilter) return false;
      if (actionFilter !== 'all' && l.action !== actionFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesAction = l.action.toLowerCase().includes(q);
        const matchesEntity = l.entity.toLowerCase().includes(q);
        const matchesActor = l.actorEmail?.toLowerCase().includes(q) || false;
        const matchesId = l.entityId.toLowerCase().includes(q);
        if (!matchesAction && !matchesEntity && !matchesActor && !matchesId) return false;
      }
      return true;
    });
  }, [logs, roleFilter, actionFilter, searchQuery]);

  // Markdown Export Functionality
  const handleExportMarkdown = () => {
    let md = `# Competition Platform — Security & Audit Log Report\n\n`;
    md += `> **Audit Report Generated:** ${new Date().toUTCString()}  \n`;
    md += `> **Edition ID:** \`${competitionId || 'Active Edition'}\`  \n`;
    md += `> **Total Events In Scope:** ${filteredLogs.length} (filtered from ${logs.length} total)  \n\n`;

    md += `## 1. Platform Activity Distribution\n\n`;
    md += `| Category | Total Events | Distribution |\n`;
    md += `| :--- | :--- | :--- |\n`;
    md += `| **Administrator Actions** | ${stats.adminCount} | ${stats.adminPct}% |\n`;
    md += `| **Team Leader Operations** | ${stats.leaderCount} | ${stats.leaderPct}% |\n`;
    md += `| **System & Compliance** | ${stats.systemCount} | ${stats.systemPct}% |\n`;
    md += `| **Total Audit Trail** | ${stats.total} | 100% |\n\n`;

    md += `## 2. Chronological Audit Trail\n\n`;
    md += `| Timestamp (UTC) | Role | Actor | Action | Entity | Target ID | Details |\n`;
    md += `| :--- | :--- | :--- | :--- | :--- | :--- | :--- |\n`;

    filteredLogs.forEach((log) => {
      const role = getLogRole(log.action).toUpperCase();
      const actor = log.actorEmail || (log.actorId ? `User (${log.actorId.slice(0, 8)})` : 'System');
      const diffSummary = getDiffSummaryText(log.oldValue, log.newValue).replace(/\|/g, '/');
      md += `| ${log.createdAt} | ${role} | ${actor} | \`${log.action}\` | ${log.entity} | \`${log.entityId.slice(0, 12)}\` | ${diffSummary} |\n`;
    });

    md += `\n---\n*Report generated automatically from the immutable audit logs table.*  \n`;

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `audit-log-report-${new Date().toISOString().slice(0, 10)}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleConfirmPurge = () => {
    if (!purgeConfirmed) return;
    startPurge(async () => {
      const res = await purgeAuditLogsAction({
        olderThanDays: purgeOlderThanDays === 0 ? undefined : purgeOlderThanDays,
      });
      setPurgeFeedback({
        success: res.success,
        message: res.message || res.error || 'Operation completed.',
      });
      if (res.success) {
        setTimeout(() => {
          setIsPurgeModalOpen(false);
          setPurgeFeedback(null);
          setPurgeConfirmed(false);
          window.location.reload();
        }, 1500);
      }
    });
  };

  return (
    <div className="space-y-5">
      {/* Visual Activity Map / Metrics Dashboard */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="p-4 border bg-card/60 backdrop-blur flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Total Logged Events
            </span>
            <p className="text-2xl font-black text-foreground">{stats.total}</p>
          </div>
          <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Activity className="h-5 w-5" />
          </div>
        </Card>

        <Card className="p-4 border bg-card/60 backdrop-blur flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-sky-600 dark:text-sky-400">
              Admin Operations
            </span>
            <div className="flex items-baseline gap-2">
              <p className="text-2xl font-black text-foreground">{stats.adminCount}</p>
              <span className="text-xs text-muted-foreground font-mono">({stats.adminPct}%)</span>
            </div>
          </div>
          <div className="h-10 w-10 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
            <Shield className="h-5 w-5" />
          </div>
        </Card>

        <Card className="p-4 border bg-card/60 backdrop-blur flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Team Leader Actions
            </span>
            <div className="flex items-baseline gap-2">
              <p className="text-2xl font-black text-foreground">{stats.leaderCount}</p>
              <span className="text-xs text-muted-foreground font-mono">({stats.leaderPct}%)</span>
            </div>
          </div>
          <div className="h-10 w-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <User className="h-5 w-5" />
          </div>
        </Card>

        <Card className="p-4 border bg-card/60 backdrop-blur flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              System & Maintenance
            </span>
            <div className="flex items-baseline gap-2">
              <p className="text-2xl font-black text-foreground">{stats.systemCount}</p>
              <span className="text-xs text-muted-foreground font-mono">({stats.systemPct}%)</span>
            </div>
          </div>
          <div className="h-10 w-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Layers className="h-5 w-5" />
          </div>
        </Card>
      </div>

      {/* Visual Activity Map Timeline Bar */}
      <Card className="p-4 border bg-card/60 backdrop-blur space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-foreground flex items-center gap-1.5">
            <Activity className="h-4 w-4 text-primary" />
            <span>Platform Activity Distribution Map</span>
          </span>
          <span className="text-muted-foreground text-[11px]">
            {stats.total} total trace points captured
          </span>
        </div>

        {/* Proportional Segmented Progress Bar */}
        <div className="h-3 w-full rounded-full bg-muted/60 overflow-hidden flex">
          {stats.adminPct > 0 && (
            <div
              style={{ width: `${stats.adminPct}%` }}
              className="bg-sky-500 hover:bg-sky-400 transition-all cursor-pointer"
              title={`Admin Actions: ${stats.adminCount} (${stats.adminPct}%)`}
            />
          )}
          {stats.leaderPct > 0 && (
            <div
              style={{ width: `${stats.leaderPct}%` }}
              className="bg-emerald-500 hover:bg-emerald-400 transition-all cursor-pointer"
              title={`Leader Actions: ${stats.leaderCount} (${stats.leaderPct}%)`}
            />
          )}
          {stats.systemPct > 0 && (
            <div
              style={{ width: `${stats.systemPct}%` }}
              className="bg-amber-500 hover:bg-amber-400 transition-all cursor-pointer"
              title={`System Events: ${stats.systemCount} (${stats.systemPct}%)`}
            />
          )}
        </div>

        <div className="flex flex-wrap items-center gap-4 text-[11px] pt-1">
          <div className="flex items-center gap-1.5">
            <div className="h-2.5 w-2.5 rounded-full bg-sky-500" />
            <span className="text-muted-foreground">Admin Operations ({stats.adminPct}%)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            <span className="text-muted-foreground">Team Leader Actions ({stats.leaderPct}%)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="h-2.5 w-2.5 rounded-full bg-amber-500" />
            <span className="text-muted-foreground">System & Purges ({stats.systemPct}%)</span>
          </div>
        </div>
      </Card>

      {/* Action Bar: Search, Filters, Export & Purge */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-3 rounded-xl border bg-card/60 backdrop-blur">
        {/* Search */}
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search action, entity, actor or ID..."
            className="pl-9 h-9 text-xs"
          />
        </div>

        {/* Role and Action Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Role Filter Tabs */}
          <div className="flex items-center rounded-lg border bg-muted/30 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setRoleFilter('all')}
              className={`px-2.5 py-1 rounded-md font-medium transition-all ${
                roleFilter === 'all'
                  ? 'bg-background text-foreground shadow-2xs font-bold'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              All ({logs.length})
            </button>
            <button
              type="button"
              onClick={() => setRoleFilter('admin')}
              className={`px-2.5 py-1 rounded-md font-medium transition-all ${
                roleFilter === 'admin'
                  ? 'bg-sky-500/10 text-sky-700 dark:text-sky-300 shadow-2xs font-bold'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Admin ({stats.adminCount})
            </button>
            <button
              type="button"
              onClick={() => setRoleFilter('leader')}
              className={`px-2.5 py-1 rounded-md font-medium transition-all ${
                roleFilter === 'leader'
                  ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 shadow-2xs font-bold'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Leader ({stats.leaderCount})
            </button>
            <button
              type="button"
              onClick={() => setRoleFilter('system')}
              className={`px-2.5 py-1 rounded-md font-medium transition-all ${
                roleFilter === 'system'
                  ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300 shadow-2xs font-bold'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              System ({stats.systemCount})
            </button>
          </div>

          {/* Action Select */}
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="h-9 rounded-md border border-input bg-background px-3 text-xs"
          >
            <option value="all">All Action Types</option>
            {distinctActions.map((act) => (
              <option key={act} value={act}>
                {act}
              </option>
            ))}
          </select>

          {/* Export Markdown Button */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleExportMarkdown}
            className="h-9 text-xs gap-1.5 font-semibold"
            title="Download audit logs as Markdown report"
          >
            <Download className="h-3.5 w-3.5 text-primary" />
            <span>Export (.md)</span>
          </Button>

          {/* Purge Button */}
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={() => setIsPurgeModalOpen(true)}
            className="h-9 text-xs gap-1.5 font-semibold"
            title="Purge historical audit logs"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Purge Logs</span>
          </Button>
        </div>
      </div>

      {/* Logs Table */}
      <Card className="border bg-card/60 backdrop-blur overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-muted/50 text-muted-foreground uppercase text-[10px] tracking-wider border-b">
              <tr>
                <th className="py-3 px-4 w-8"></th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Entity</th>
                <th className="py-3 px-4">Target ID</th>
                <th className="py-3 px-4">Actor</th>
                <th className="py-3 px-4">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border font-mono text-[11px]">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-muted-foreground italic font-sans">
                    No audit records matching the specified filters.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => {
                  const isExpanded = expandedId === log.id;
                  const role = getLogRole(log.action);
                  return (
                    <React.Fragment key={log.id}>
                      <tr
                        onClick={() => setExpandedId(isExpanded ? null : log.id)}
                        className="hover:bg-muted/30 cursor-pointer transition-colors"
                      >
                        <td className="py-3 px-4 text-muted-foreground">
                          {isExpanded ? (
                            <ChevronDown className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronRight className="h-3.5 w-3.5" />
                          )}
                        </td>
                        <td className="py-3 px-4">
                          {role === 'leader' && (
                            <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 text-[9px] uppercase font-bold">
                              Leader
                            </Badge>
                          )}
                          {role === 'admin' && (
                            <Badge className="bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30 text-[9px] uppercase font-bold">
                              Admin
                            </Badge>
                          )}
                          {role === 'system' && (
                            <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30 text-[9px] uppercase font-bold">
                              System
                            </Badge>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <Badge variant="outline" className="font-mono text-[10px] font-bold">
                            {log.action}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-foreground font-semibold">
                          {log.entity}
                        </td>
                        <td className="py-3 px-4 text-muted-foreground truncate max-w-[120px]" title={log.entityId}>
                          {log.entityId.slice(0, 12)}...
                        </td>
                        <td className="py-3 px-4 text-muted-foreground font-sans">
                          {log.actorEmail || (log.actorId ? log.actorId.slice(0, 8) : 'System / Auto')}
                        </td>
                        <td className="py-3 px-4 text-muted-foreground/80 font-mono text-[11px]" suppressHydrationWarning>
                          <FormattedDate date={log.createdAt} format="datetime" />
                        </td>
                      </tr>

                      {/* Expandable JSON & Visual Diff View */}
                      {isExpanded && (
                        <tr className="bg-muted/20">
                          <td colSpan={7} className="p-4 border-b space-y-3">
                            <VisualDiff oldVal={log.oldValue} newVal={log.newValue} />

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
                              <div className="p-3 rounded-lg border bg-background space-y-1">
                                <span className="text-[10px] uppercase font-bold text-muted-foreground flex items-center gap-1">
                                  <Terminal className="h-3 w-3" />
                                  <span>Old State Value</span>
                                </span>
                                <pre className="text-[11px] text-muted-foreground whitespace-pre-wrap overflow-x-auto max-h-40">
                                  {log.oldValue
                                    ? JSON.stringify(log.oldValue, null, 2)
                                    : 'null'}
                                </pre>
                              </div>

                              <div className="p-3 rounded-lg border bg-background space-y-1">
                                <span className="text-[10px] uppercase font-bold text-primary flex items-center gap-1">
                                  <Terminal className="h-3 w-3" />
                                  <span>New Mutated State</span>
                                </span>
                                <pre className="text-[11px] text-primary whitespace-pre-wrap overflow-x-auto max-h-40">
                                  {log.newValue
                                    ? JSON.stringify(log.newValue, null, 2)
                                    : 'null'}
                                </pre>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Purge Logs Modal */}
      {isPurgeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in-0">
          <Card className="w-full max-w-md p-6 border shadow-2xl bg-card space-y-5">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2 text-destructive font-bold text-base">
                <AlertTriangle className="h-5 w-5" />
                <span>Purge Audit Trail Records</span>
              </div>
              <button
                type="button"
                onClick={() => setIsPurgeModalOpen(false)}
                className="p-1 rounded-md text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-muted-foreground">
              <p>
                Purging removes selected audit log records from PostgreSQL permanently. This action is irreversible.
              </p>
              <div className="p-3 rounded-lg bg-destructive/10 text-destructive border border-destructive/20 text-xs">
                <strong>Compliance Notice:</strong> A final immutable <code className="font-mono font-bold">PURGE_AUDIT_LOGS</code> entry will be created capturing who performed the purge and when.
              </div>

              <div className="space-y-1.5 pt-2">
                <label className="text-xs font-bold text-foreground block">
                  Select Purge Timeframe:
                </label>
                <select
                  value={purgeOlderThanDays}
                  onChange={(e) => setPurgeOlderThanDays(Number(e.target.value))}
                  className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs text-foreground"
                >
                  <option value={30}>Purge logs older than 30 days</option>
                  <option value={14}>Purge logs older than 14 days</option>
                  <option value={7}>Purge logs older than 7 days</option>
                  <option value={0}>Purge ALL historical logs (Entire edition)</option>
                </select>
              </div>

              <div className="pt-2 flex items-center gap-2">
                <input
                  type="checkbox"
                  id="confirm-purge"
                  checked={purgeConfirmed}
                  onChange={(e) => setPurgeConfirmed(e.target.checked)}
                  className="rounded border-input text-destructive focus:ring-destructive h-4 w-4"
                />
                <label htmlFor="confirm-purge" className="text-xs text-foreground cursor-pointer font-medium">
                  I understand this permanently removes audit history.
                </label>
              </div>

              {purgeFeedback && (
                <div
                  className={`p-3 rounded-md text-xs font-semibold flex items-center gap-2 ${
                    purgeFeedback.success
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'bg-destructive/15 text-destructive'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{purgeFeedback.message}</span>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsPurgeModalOpen(false)}
                disabled={isPurging}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={handleConfirmPurge}
                disabled={!purgeConfirmed || isPurging}
                className="gap-1.5"
              >
                {isPurging ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                    <span>Purging...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Execute Purge</span>
                  </>
                )}
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
