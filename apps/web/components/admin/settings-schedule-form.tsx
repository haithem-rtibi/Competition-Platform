'use client';

import React, { useState, useTransition } from 'react';
import { updateScheduleSettingsAction } from '../../lib/actions/admin';
import { Input, Button, Card, Alert, Badge } from '@competition/ui';
import {
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Save,
  Globe,
  SlidersHorizontal,
} from 'lucide-react';
import { AdminHelp } from './admin-help';

interface SettingsScheduleFormProps {
  initialData: {
    registrationStatus: 'open' | 'closed' | 'scheduled';
    registrationDeadline: string | null;
    submissionDeadline: string | null;
    timezone: string;
  };
}

export function SettingsScheduleForm({ initialData }: SettingsScheduleFormProps) {
  const [status, setStatus] = useState(initialData.registrationStatus);
  const [regDeadline, setRegDeadline] = useState(
    initialData.registrationDeadline
      ? new Date(initialData.registrationDeadline).toISOString().slice(0, 16)
      : ''
  );
  const [subDeadline, setSubDeadline] = useState(
    initialData.submissionDeadline
      ? new Date(initialData.submissionDeadline).toISOString().slice(0, 16)
      : ''
  );
  const [timezone, setTimezone] = useState(initialData.timezone || 'Africa/Tunis');

  const [notification, setNotification] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData();
    formData.set('registrationStatus', status);
    if (regDeadline) formData.set('registrationDeadline', regDeadline);
    if (subDeadline) formData.set('submissionDeadline', subDeadline);
    formData.set('timezone', timezone);

    startTransition(async () => {
      const res = await updateScheduleSettingsAction(formData);
      if (res.success) {
        setNotification({
          type: 'success',
          message: 'Competition schedule and deadlines updated successfully.',
        });
      } else {
        setNotification({
          type: 'error',
          message: res.error || 'Failed to update schedule settings.',
        });
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {notification && (
        <Alert
          variant={notification.type === 'error' ? 'destructive' : 'default'}
          className={`flex items-start justify-between py-3 text-xs ${
            notification.type === 'success'
              ? 'border-primary/40 bg-primary/10 text-primary'
              : ''
          }`}
        >
          <div className="flex items-center gap-2">
            {notification.type === 'error' ? (
              <AlertCircle className="h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            )}
            <span>{notification.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotification(null)}
            className="text-muted-foreground hover:text-foreground text-xs underline"
          >
            Dismiss
          </button>
        </Alert>
      )}

      {/* Global Timezone Synchronization */}
      <Card className="p-5 border bg-card/60 backdrop-blur space-y-3">
        <div className="flex items-center justify-between border-b pb-2">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <Globe className="h-4 w-4 text-primary" />
            <span>Canonical Timezone & Localization</span>
          </h3>
          <Badge variant="outline" className="font-mono text-[10px]">
            {timezone}
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          All deadlines are stored in ISO UTC in Supabase and formatted for teams in this canonical timezone to prevent scheduling drift.
        </p>

        <div className="max-w-md pt-1 space-y-1">
          <label className="text-xs font-semibold">Display Timezone</label>
          <select
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-xs"
          >
            <option value="Africa/Tunis">Africa/Tunis (CET / UTC+1)</option>
            <option value="UTC">UTC (Coordinated Universal Time)</option>
            <option value="Europe/Paris">Europe/Paris (CET / CEST)</option>
            <option value="Europe/London">Europe/London (GMT / BST)</option>
            <option value="America/New_York">America/New_York (EST / EDT)</option>
            <option value="America/Los_Angeles">America/Los_Angeles (PST / PDT)</option>
            <option value="Asia/Dubai">Asia/Dubai (GST / UTC+4)</option>
          </select>
        </div>
      </Card>

      {/* Registration Timeline Window */}
      <Card className="p-5 border bg-card/60 backdrop-blur space-y-4">
        <h3 className="text-sm font-bold border-b pb-2 text-foreground flex items-center gap-2">
          <Calendar className="h-4 w-4 text-primary" />
          <span>Registration Window Controls</span>
        </h3>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5">
              <label className="text-xs font-semibold">Registration Status</label>
              <AdminHelp id="registration_status" />
            </div>
            <div className="grid grid-cols-3 gap-3">
              {(['open', 'closed', 'scheduled'] as const).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setStatus(opt)}
                  className={`p-3 rounded-lg border text-left transition-all ${
                    status === opt
                      ? 'border-primary ring-2 ring-primary/40 bg-primary/5 font-semibold text-foreground'
                      : 'border-border text-muted-foreground hover:bg-muted/50'
                  }`}
                >
                  <p className="text-xs font-bold uppercase">{opt}</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    {opt === 'open'
                      ? 'Accepting new teams'
                      : opt === 'closed'
                      ? 'Signups locked'
                      : 'Guided by deadline'}
                  </p>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1 pt-1">
            <div className="flex items-center gap-1.5">
              <label className="text-xs font-semibold">Registration Cutoff Deadline</label>
              <AdminHelp id="registration_deadline" />
            </div>
            <Input
              type="datetime-local"
              value={regDeadline}
              onChange={(e) => setRegDeadline(e.target.value)}
              className="text-xs max-w-md"
            />
            <p className="text-[11px] text-muted-foreground">
              Candidate leaders will no longer be permitted to register teams after this timestamp.
            </p>
          </div>
        </div>
      </Card>

      {/* Project Deliverable Cutoff */}
      <Card className="p-5 border bg-card/60 backdrop-blur space-y-4">
        <h3 className="text-sm font-bold border-b pb-2 text-foreground flex items-center gap-2">
          <Clock className="h-4 w-4 text-primary" />
          <span>Project Deliverables Cutoff</span>
        </h3>

        <div className="space-y-1">
          <div className="flex items-center gap-1.5">
            <label className="text-xs font-semibold">Submission Deadline</label>
            <AdminHelp id="submission_deadline" />
          </div>
          <Input
            type="datetime-local"
            value={subDeadline}
            onChange={(e) => setSubDeadline(e.target.value)}
            className="text-xs max-w-md"
          />
          <p className="text-[11px] text-muted-foreground">
            Teams cannot upload or modify GitHub repositories and Markdown documentation after this deadline.
          </p>
        </div>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" disabled={isPending} className="gap-2">
          {isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          <span>Save Unified Schedule & Deadlines</span>
        </Button>
      </div>
    </form>
  );
}
