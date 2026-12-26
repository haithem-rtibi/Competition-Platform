'use client';

import React, { useEffect, useState } from 'react';
import { getTimeRemaining, formatDateTimeInTimezone, type TimeRemaining } from '@competition/core';
import { Card } from '@competition/ui';
import { Clock, AlertCircle } from 'lucide-react';

interface CountdownTimerProps {
  deadline: string | null;
  timezone?: string;
  label?: string;
  registrationStatus?: string;
  compact?: boolean;
  className?: string;
}

export function CountdownTimer({
  deadline,
  timezone = 'Africa/Tunis',
  label = 'Registration Closes In',
  registrationStatus = 'open',
  compact = false,
  className = '',
}: CountdownTimerProps) {
  const [mounted, setMounted] = useState(false);
  const [remaining, setRemaining] = useState<TimeRemaining>({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    totalMilliseconds: 0,
    isPast: true,
  });

  useEffect(() => {
    setMounted(true);

    if (!deadline) return;

    setRemaining(getTimeRemaining(deadline));

    const interval = setInterval(() => {
      const current = getTimeRemaining(deadline);
      setRemaining(current);
      if (current.isPast) {
        clearInterval(interval);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [deadline]);

  if (!deadline) {
    return null;
  }

  const isClosed = registrationStatus !== 'open' || remaining.isPast;
  const formattedDeadline = formatDateTimeInTimezone(deadline, timezone);

  // Compact Mode (for embedding inside admin cards without redundant borders or padding)
  if (compact) {
    if (isClosed) {
      return (
        <div className="flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-destructive/10 text-destructive text-xs font-semibold">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{registrationStatus !== 'open' ? 'Registration Closed' : 'Deadline Expired'}</span>
        </div>
      );
    }

    return (
      <div className={`w-full ${className}`}>
        <div className="grid grid-cols-4 gap-1.5 sm:gap-2.5 w-full font-mono text-center">
          <div className="flex flex-col items-center justify-center py-2 px-1 rounded-lg bg-muted/60 border border-border/40">
            <span className="text-lg sm:text-2xl font-bold tracking-tight text-primary">
              {mounted ? String(remaining.days).padStart(2, '0') : '--'}
            </span>
            <span className="text-[9px] sm:text-[10px] font-sans font-semibold text-muted-foreground uppercase mt-0.5">
              Days
            </span>
          </div>
          <div className="flex flex-col items-center justify-center py-2 px-1 rounded-lg bg-muted/60 border border-border/40">
            <span className="text-lg sm:text-2xl font-bold tracking-tight text-primary">
              {mounted ? String(remaining.hours).padStart(2, '0') : '--'}
            </span>
            <span className="text-[9px] sm:text-[10px] font-sans font-semibold text-muted-foreground uppercase mt-0.5">
              Hours
            </span>
          </div>
          <div className="flex flex-col items-center justify-center py-2 px-1 rounded-lg bg-muted/60 border border-border/40">
            <span className="text-lg sm:text-2xl font-bold tracking-tight text-primary">
              {mounted ? String(remaining.minutes).padStart(2, '0') : '--'}
            </span>
            <span className="text-[9px] sm:text-[10px] font-sans font-semibold text-muted-foreground uppercase mt-0.5">
              Mins
            </span>
          </div>
          <div className="flex flex-col items-center justify-center py-2 px-1 rounded-lg bg-muted/60 border border-border/40">
            <span className="text-lg sm:text-2xl font-bold tracking-tight text-primary">
              {mounted ? String(remaining.seconds).padStart(2, '0') : '--'}
            </span>
            <span className="text-[9px] sm:text-[10px] font-sans font-semibold text-muted-foreground uppercase mt-0.5">
              Secs
            </span>
          </div>
        </div>
      </div>
    );
  }

  // Standalone Card Mode (for public landing page & leader portal)
  return (
    <Card className={`p-4 sm:p-6 border shadow-xs bg-card/60 backdrop-blur-sm overflow-hidden ${className}`}>
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 sm:gap-6">
        <div className="space-y-1 text-center md:text-left min-w-0">
          <div className="flex items-center justify-center md:justify-start gap-2 text-xs sm:text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            <Clock className="h-4 w-4 text-primary shrink-0" />
            <span className="truncate">{label}</span>
          </div>
          <p className="text-xs text-muted-foreground">
            Deadline: <span className="font-medium text-foreground">{formattedDeadline}</span> ({timezone})
          </p>
        </div>

        {isClosed ? (
          <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-destructive/10 text-destructive text-sm font-semibold shrink-0">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{registrationStatus !== 'open' ? 'Registration Closed' : 'Deadline Expired'}</span>
          </div>
        ) : (
          <div className="w-full md:w-auto max-w-xs sm:max-w-sm">
            <div className="grid grid-cols-4 gap-1.5 sm:gap-2.5 font-mono text-center">
              <div className="flex flex-col items-center justify-center py-2 px-1 sm:py-2.5 sm:px-2 bg-muted/60 rounded-lg border border-border/40">
                <span className="text-xl sm:text-2xl font-bold tracking-tight text-primary">
                  {mounted ? String(remaining.days).padStart(2, '0') : '--'}
                </span>
                <span className="text-[9px] sm:text-[10px] font-sans font-semibold text-muted-foreground uppercase mt-0.5">
                  Days
                </span>
              </div>
              <div className="flex flex-col items-center justify-center py-2 px-1 sm:py-2.5 sm:px-2 bg-muted/60 rounded-lg border border-border/40">
                <span className="text-xl sm:text-2xl font-bold tracking-tight text-primary">
                  {mounted ? String(remaining.hours).padStart(2, '0') : '--'}
                </span>
                <span className="text-[9px] sm:text-[10px] font-sans font-semibold text-muted-foreground uppercase mt-0.5">
                  Hours
                </span>
              </div>
              <div className="flex flex-col items-center justify-center py-2 px-1 sm:py-2.5 sm:px-2 bg-muted/60 rounded-lg border border-border/40">
                <span className="text-xl sm:text-2xl font-bold tracking-tight text-primary">
                  {mounted ? String(remaining.minutes).padStart(2, '0') : '--'}
                </span>
                <span className="text-[9px] sm:text-[10px] font-sans font-semibold text-muted-foreground uppercase mt-0.5">
                  Mins
                </span>
              </div>
              <div className="flex flex-col items-center justify-center py-2 px-1 sm:py-2.5 sm:px-2 bg-muted/60 rounded-lg border border-border/40">
                <span className="text-xl sm:text-2xl font-bold tracking-tight text-primary">
                  {mounted ? String(remaining.seconds).padStart(2, '0') : '--'}
                </span>
                <span className="text-[9px] sm:text-[10px] font-sans font-semibold text-muted-foreground uppercase mt-0.5">
                  Secs
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
