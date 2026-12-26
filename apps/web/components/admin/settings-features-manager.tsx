'use client';

import React, { useState, useTransition } from 'react';
import { updateFeatureFlagAction } from '../../lib/actions/admin';
import { Card, Badge, Alert } from '@competition/ui';
import {
  ToggleLeft,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Trophy,
  Users,
  BookOpen,
  Bell,
  Wrench,
} from 'lucide-react';
import { AdminHelp } from './admin-help';

export interface FeatureFlagItem {
  key: string;
  label: string;
  description: string;
  enabled: boolean;
  helpId: string;
}

interface SettingsFeaturesManagerProps {
  initialFlags: FeatureFlagItem[];
}

export function SettingsFeaturesManager({
  initialFlags,
}: SettingsFeaturesManagerProps) {
  const [flags, setFlags] = useState<FeatureFlagItem[]>(initialFlags);
  const [notification, setNotification] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleToggle = (key: string, currentVal: boolean) => {
    const newVal = !currentVal;
    startTransition(async () => {
      const res = await updateFeatureFlagAction(key, newVal);
      if (res.success) {
        setFlags((prev) =>
          prev.map((f) => (f.key === key ? { ...f, enabled: newVal } : f))
        );
        setNotification({
          type: 'success',
          message: `Feature flag "${key}" updated to ${newVal ? 'ENABLED' : 'DISABLED'}.`,
        });
      } else {
        setNotification({
          type: 'error',
          message: res.error || 'Failed to update feature flag.',
        });
      }
    });
  };

  return (
    <div className="space-y-4">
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

      <div className="space-y-3">
        {flags.map((flag) => (
          <Card
            key={flag.key}
            className="p-4 border bg-card/60 backdrop-blur flex items-center justify-between gap-4"
          >
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-foreground">
                  {flag.label}
                </span>
                <AdminHelp id={flag.helpId} />
                <Badge
                  variant={flag.enabled ? 'default' : 'secondary'}
                  className="text-[10px] px-1.5 py-0"
                >
                  {flag.enabled ? 'Enabled' : 'Disabled'}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {flag.description}
              </p>
            </div>

            <button
              type="button"
              onClick={() => handleToggle(flag.key, flag.enabled)}
              disabled={isPending}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 ${
                flag.enabled ? 'bg-primary' : 'bg-muted'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                  flag.enabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </Card>
        ))}
      </div>
    </div>
  );
}
