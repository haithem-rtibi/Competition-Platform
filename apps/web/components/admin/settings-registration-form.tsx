'use client';

import React, { useState, useTransition } from 'react';
import { updateRegistrationSettingsAction } from '../../lib/actions/admin';
import { Input, Button, Card, Alert } from '@competition/ui';
import { Calendar, CheckCircle2, AlertCircle, Loader2, Save } from 'lucide-react';
import { AdminHelp } from './admin-help';

interface SettingsRegistrationFormProps {
  initialData: {
    registrationStatus: 'open' | 'closed' | 'scheduled';
    registrationDeadline: string | null;
    registrationTimezone: string;
  };
}

export function SettingsRegistrationForm({
  initialData,
}: SettingsRegistrationFormProps) {
  const [status, setStatus] = useState(initialData.registrationStatus);
  const [deadline, setDeadline] = useState(
    initialData.registrationDeadline
      ? new Date(initialData.registrationDeadline).toISOString().slice(0, 16)
      : ''
  );
  const [timezone, setTimezone] = useState(
    initialData.registrationTimezone || 'Africa/Tunis'
  );

  const [notification, setNotification] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData();
    formData.set('registrationStatus', status);
    if (deadline) formData.set('registrationDeadline', deadline);
    formData.set('registrationTimezone', timezone);

    startTransition(async () => {
      const res = await updateRegistrationSettingsAction(formData);
      if (res.success) {
        setNotification({
          type: 'success',
          message: 'Registration window settings updated successfully.',
        });
      } else {
        setNotification({
          type: 'error',
          message: res.error || 'Failed to update registration settings.',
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5">
                <label className="text-xs font-semibold">Registration Deadline</label>
                <AdminHelp id="registration_deadline" />
              </div>
              <Input
                type="datetime-local"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="text-xs"
              />
              <p className="text-[11px] text-muted-foreground">
                Cutoff timestamp for candidate leader signups.
              </p>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold">Canonical Display Timezone</label>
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
              <p className="text-[11px] text-muted-foreground">
                Stored canonically in UTC; displayed formatted with this timezone.
              </p>
            </div>
          </div>
        </div>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" disabled={isPending} className="gap-2">
          {isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          <span>Save Registration Settings</span>
        </Button>
      </div>
    </form>
  );
}
