'use client';

import React, { useState, useEffect, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Button,
  Input,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
  Alert,
} from '@competition/ui';
import { loginAction, type LoginState } from '../../lib/actions/auth';
import { AlertCircle, Loader2, Trophy, ArrowRight, ShieldCheck } from 'lucide-react';

interface LoginFormProps {
  captchaEnabled?: boolean;
  captchaSiteKey?: string | null;
}

export function LoginForm({
  captchaEnabled = false,
  captchaSiteKey = null,
}: LoginFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [turnstileToken, setTurnstileToken] = useState<string>('');
  const [state, setState] = useState<LoginState | null>(null);

  const isTestSiteKey =
    !captchaSiteKey ||
    captchaSiteKey === '1x00000000000000000000AA' ||
    captchaSiteKey.startsWith('1x') ||
    captchaSiteKey.includes('test');

  // Initialize Turnstile script if CAPTCHA is enabled
  useEffect(() => {
    if (!captchaEnabled || !captchaSiteKey) {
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
          const container = document.getElementById('turnstile-login-container');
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
    const formData = new FormData(e.currentTarget);
    const tokenToSend = turnstileToken || (isTestSiteKey ? 'mock-turnstile-token' : '');
    if (tokenToSend) {
      formData.set('turnstileToken', tokenToSend);
    }

    startTransition(async () => {
      const result = await loginAction(null, formData);
      setState(result);

      if (result.success && result.redirectTo) {
        router.push(result.redirectTo);
        router.refresh();
      }
    });
  };

  return (
    <Card className="border shadow-lg">
      <CardHeader className="space-y-2 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm mb-1">
          <Trophy className="h-6 w-6" />
        </div>
        <CardTitle className="text-2xl font-bold tracking-tight">Welcome Back</CardTitle>
        <CardDescription className="text-sm text-muted-foreground">
          Sign in to access your team portal or competition dashboard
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

          {/* Email Address */}
          <div className="space-y-1.5">
            <label
              htmlFor="email"
              className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
            >
              Email Address
            </label>
            <Input
              id="email"
              name="email"
              type="email"
              placeholder="leader@university.edu"
              required
              autoComplete="email"
              disabled={isPending}
            />
            {state?.fieldErrors?.email && (
              <p className="text-xs text-destructive">{state.fieldErrors.email[0]}</p>
            )}
          </div>

          {/* Password */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="password"
                className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
              >
                Password
              </label>
            </div>
            <Input
              id="password"
              name="password"
              type="password"
              placeholder="••••••••"
              required
              autoComplete="current-password"
              disabled={isPending}
            />
            {state?.fieldErrors?.password && (
              <p className="text-xs text-destructive">{state.fieldErrors.password[0]}</p>
            )}
          </div>

          {/* Cloudflare Turnstile CAPTCHA */}
          {captchaEnabled && (
            <div className="space-y-1 pt-2">
              <div id="turnstile-login-container" className="flex justify-center" />
              {!turnstileToken && !isTestSiteKey && (
                <div className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                  <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                  <span>Security verification required before sign-in</span>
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
                <span>Signing In...</span>
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <span>Sign In</span>
                <ArrowRight className="h-4 w-4" />
              </span>
            )}
          </Button>

          <div className="text-center text-xs text-muted-foreground pt-1">
            Need to register a new team?{' '}
            <Link href="/register" className="font-semibold text-primary hover:underline">
              Create Team Account
            </Link>
          </div>
        </CardFooter>
      </form>
    </Card>
  );
}
