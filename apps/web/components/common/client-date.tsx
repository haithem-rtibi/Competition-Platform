'use client';

import React, { useState, useEffect } from 'react';

interface FormattedDateProps {
  date: string | Date | number;
  format?: 'date' | 'time' | 'datetime';
  className?: string;
}

export function FormattedDate({
  date,
  format = 'datetime',
  className,
}: FormattedDateProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const d = new Date(date);
  if (isNaN(d.getTime())) return null;

  if (!mounted) {
    // Deterministic fallback rendered on server and initial client hydration
    const iso = d.toISOString();
    const fallbackText =
      format === 'date'
        ? iso.slice(0, 10)
        : format === 'time'
        ? iso.slice(11, 16)
        : iso.replace('T', ' ').slice(0, 19);

    return (
      <span className={className} suppressHydrationWarning>
        {fallbackText}
      </span>
    );
  }

  // Once mounted on client, format in user's browser locale & timezone
  const text =
    format === 'date'
      ? d.toLocaleDateString()
      : format === 'time'
      ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : d.toLocaleString();

  return (
    <span className={className} suppressHydrationWarning>
      {text}
    </span>
  );
}
