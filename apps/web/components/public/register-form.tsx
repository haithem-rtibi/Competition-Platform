'use client';

import React, { useState, useEffect, useTransition } from 'react';
import Link from 'next/link';
import { Button, Input, Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter, Alert } from '@competition/ui';
import { registerLeaderAction, type RegisterLeaderState } from '../../lib/actions/auth';
import { CheckCircle2, AlertCircle, Loader2, ShieldCheck, ArrowRight } from 'lucide-react';

interface RegisterFormProps {
  competitionId: string;
  competitionName: string;
  captchaEnabled?: boolean;
  captchaSiteKey?: string | null;
}

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: string | HTMLElement,
        params: {
          sitekey: string;
          callback: (token: string) => void;
          'error-callback'?: () => void;
          'expired-callback'?: () => void;
        }
      ) => string;
      reset: (widgetId?: string) => void;
    };
  }
}

export function RegisterForm({
  competitionId,
  competitionName,
  captchaEnabled = false,
  captchaSiteKey = null,
}: RegisterFormProps) {
  const [isPending, startTransition] = useTransition();
  const [turnstileToken, setTurnstileToken] = useState<string>('');
  const [state, setState] = useState<RegisterLeaderState | null>(null);

  const isTestSiteKey =
    !captchaSiteKey ||
    captchaSiteKey === '1x00000000000000000000AA' ||
    captchaSiteKey.startsWith('1x') ||
    captchaSiteKey.includes('test');

  // Initialize Turnstile script if CAPTCHA is enabled
  useEffect(() => {
    if (!captchaEnabled || !captchaSiteKey) {
      // In development or when CAPTCHA is disabled, supply mock token
      setTurnstileToken('mock-turnstile-token');
      return;
    }

    if (isTestSiteKey) {
      setTurnstileToken('mock-turnstile-token');
    }

    const scriptId = 'cf-turnstile-script';
    let script = document.getElementById(scriptId) as HTMLScriptElement | null;

    const renderWidget = () => {
      if (window.turnstile) {
        try {
          const container = document.getElementById('turnstile-container');
          if (container) {
            container.innerHTML = '';
            window.turnstile.render(container, {
              sitekey: captchaSiteKey,
              callback: (token: string) => {
                setTurnstileToken(token);
              },
              'error-callback': () => {
                console.warn('[Turnstile] Cloudflare widget encountered an error.');
                if (isTestSiteKey) {
                  setTurnstileToken('mock-turnstile-token');
                }
              },
              'expired-callback': () => {
                if (!isTestSiteKey) {
                  setTurnstileToken('');
                }
              },
            });
          }
        } catch (e) {
          console.error('[Turnstile] Render error:', e);
          if (isTestSiteKey) {
            setTurnstileToken('mock-turnstile-token');
          }
        }
      }
    };

    if (!script) {
      script = document.createElement('script');
      script.id = scriptId;
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.defer = true;
      script.onload = () => {
        renderWidget();
      };
      script.onerror = () => {
        console.warn('[Turnstile] Failed to load Cloudflare script.');
        if (isTestSiteKey) {
          setTurnstileToken('mock-turnstile-token');
        }
      };
      document.body.appendChild(script);
    } else if (window.turnstile) {
      renderWidget();
    } else {
      const poll = setInterval(() => {
        if (window.turnstile) {
          clearInterval(poll);
          renderWidget();
        }
      }, 100);
      setTimeout(() => clearInterval(poll), 4000);
    }
  }, [captchaEnabled, captchaSiteKey, isTestSiteKey]);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);
    formData.set('competitionId', competitionId);
    const tokenToSend = turnstileToken || (isTestSiteKey ? 'mock-turnstile-token' : '');
    if (tokenToSend) {
      formData.set('turnstileToken', tokenToSend);
    }

    startTransition(async () => {
      const result = await registerLeaderAction(null, formData);
      setState(result);
    });
  };

  // Success view
  if (state?.success) {
    return (
      <Card className="border shadow-lg max-w-lg mx-auto">
        <CardHeader className="text-center space-y-3 pb-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <CardTitle className="text-2xl font-bold tracking-tight">Registration Submitted</CardTitle>
          <CardDescription className="text-sm text-muted-foreground leading-relaxed">
            {state.message || 'Your team registration has been recorded successfully.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 pt-2 text-center text-sm text-muted-foreground">
          <div className="p-4 rounded-lg bg-muted/50 border text-left space-y-2">
            <p className="font-semibold text-foreground text-xs uppercase tracking-wider">Next Steps:</p>
            <ul className="list-disc pl-5 space-y-1 text-xs">
              <li>Check your inbox at <span className="font-semibold text-foreground">{state.email}</span> for a confirmation email.</li>
              <li>Click the confirmation link to activate your team leader account.</li>
              <li>Once verified, log in to manage your team roster and prepare project submissions.</li>
            </ul>
          </div>
        </CardContent>
        <CardFooter className="pt-2 flex flex-col gap-2">
          <Button asChild className="w-full">
            <Link href="/login" className="gap-2">
              <span>Go to Login</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button variant="ghost" asChild className="w-full">
            <Link href="/">Return to Home</Link>
          </Button>
        </CardFooter>
      </Card>
    );
  }

  return (
    <Card className="border shadow-lg max-w-lg mx-auto">
      <CardHeader className="space-y-2">
        <CardTitle className="text-2xl font-bold tracking-tight">Register Team Leader</CardTitle>
        <CardDescription className="text-sm text-muted-foreground">
          Register your team for <span className="font-semibold text-foreground">{competitionName}</span>. As team leader, you will manage your team roster and project submissions.
        </CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4">
          {state?.error && (
            <Alert variant="destructive" className="flex items-start gap-2 py-3">
              <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
              <div className="text-xs leading-relaxed">{state.error}</div>
            </Alert>
          )}

          {/* Full Name */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground" htmlFor="fullName">
              Full Name <span className="text-destructive">*</span>
            </label>
            <Input
              id="fullName"
              name="fullName"
              type="text"
              placeholder="e.g. Marie Curie"
              required
              disabled={isPending}
            />
            {state?.fieldErrors?.fullName && (
              <p className="text-xs text-destructive">{state.fieldErrors.fullName[0]}</p>
            )}
          </div>

          {/* Email Address */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground" htmlFor="email">
              Email Address <span className="text-destructive">*</span>
            </label>
            <Input
              id="email"
              name="email"
              type="email"
              placeholder="leader@university.edu"
              required
              disabled={isPending}
            />
            {state?.fieldErrors?.email && (
              <p className="text-xs text-destructive">{state.fieldErrors.email[0]}</p>
            )}
          </div>

          {/* Password */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground" htmlFor="password">
              Password <span className="text-destructive">*</span>
            </label>
            <Input
              id="password"
              name="password"
              type="password"
              placeholder="At least 8 characters"
              required
              minLength={8}
              disabled={isPending}
            />
            {state?.fieldErrors?.password && (
              <p className="text-xs text-destructive">{state.fieldErrors.password[0]}</p>
            )}
          </div>

          {/* Team Name */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground" htmlFor="teamName">
              Team Name <span className="text-destructive">*</span>
            </label>
            <Input
              id="teamName"
              name="teamName"
              type="text"
              placeholder="e.g. Quantum Innovators"
              required
              disabled={isPending}
            />
            {state?.fieldErrors?.teamName && (
              <p className="text-xs text-destructive">{state.fieldErrors.teamName[0]}</p>
            )}
          </div>

          {/* Cloudflare Turnstile CAPTCHA */}
          {captchaEnabled && (
            <div className="space-y-1 pt-2">
              <div id="turnstile-container" className="flex justify-center" />
              {!turnstileToken && !isTestSiteKey && (
                <div className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                  <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                  <span>Security verification required before submission</span>
                </div>
              )}
            </div>
          )}
        </CardContent>

        <CardFooter className="flex flex-col gap-3 pt-2">
          <Button
            type="submit"
            className="w-full font-semibold"
            disabled={isPending || (captchaEnabled && !isTestSiteKey && !turnstileToken)}
          >
            {isPending ? (
              <span className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Registering Team...</span>
              </span>
            ) : (
              <span>Complete Registration</span>
            )}
          </Button>

          <p className="text-center text-xs text-muted-foreground">
            Already have an account?{' '}
            <Link href="/login" className="font-semibold text-primary hover:underline">
              Sign In
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
