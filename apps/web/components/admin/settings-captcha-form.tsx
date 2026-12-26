'use client';

import React, { useState, useTransition } from 'react';
import { updateCaptchaSettingsAction } from '../../lib/actions/admin';
import { Input, Button, Card, Alert } from '@competition/ui';
import { ShieldAlert, CheckCircle2, AlertCircle, Loader2, Save, Lock } from 'lucide-react';
import { AdminHelp } from './admin-help';

interface SettingsCaptchaFormProps {
  initialData: {
    captchaEnabled: boolean;
    captchaSiteKey: string;
  };
}

export function SettingsCaptchaForm({ initialData }: SettingsCaptchaFormProps) {
  const [enabled, setEnabled] = useState(initialData.captchaEnabled);
  const [siteKey, setSiteKey] = useState(initialData.captchaSiteKey);
  const [notification, setNotification] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await updateCaptchaSettingsAction(enabled, siteKey);
      if (res.success) {
        setNotification({
          type: 'success',
          message: 'CAPTCHA security settings saved.',
        });
      } else {
        setNotification({
          type: 'error',
          message: res.error || 'Failed to update CAPTCHA settings.',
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
          <ShieldAlert className="h-4 w-4 text-primary" />
          <span>Cloudflare Turnstile Configuration</span>
        </h3>

        <div className="space-y-4">
          <div className="flex items-center justify-between p-3 rounded-lg border bg-muted/30">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-foreground">
                  Enable Turnstile Bot Defense
                </span>
                <AdminHelp id="captcha_enabled" />
              </div>
              <p className="text-[11px] text-muted-foreground">
                Requires candidates to complete challenge before submitting leader registration.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setEnabled(!enabled)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                enabled ? 'bg-primary' : 'bg-muted'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                  enabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold">
              Turnstile Site Key (Public Client Key)
            </label>
            <Input
              value={siteKey}
              onChange={(e) => setSiteKey(e.target.value)}
              placeholder="0x4AAAAAA..."
              className="font-mono text-xs"
            />
            <p className="text-[11px] text-muted-foreground">
              Public site key from Cloudflare Turnstile dashboard.
            </p>
          </div>

          {/* Security architecture note */}
          <div className="p-3.5 rounded-lg border bg-muted/40 flex items-start gap-2.5 text-xs text-muted-foreground leading-relaxed">
            <Lock className="h-4 w-4 text-primary shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-foreground">Architecture Security Guarantee:</span> The Turnstile Secret Key is NEVER stored in database tables or readable by client RLS. It lives exclusively in server runtime environment variables (<code className="text-primary font-mono text-[11px]">TURNSTILE_SECRET_KEY</code>) and is verified server-side only.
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
          <span>Save Security Settings</span>
        </Button>
      </div>
    </form>
  );
}
