/**
 * Timezone & Canonical Deadline Helpers
 * goal.md §33: Never assume browser timezone. Deadlines canonical in UTC (TIMESTAMPTZ).
 */

export interface TimeRemaining {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalMilliseconds: number;
  isPast: boolean;
}

/**
 * Formats a canonical UTC timestamp in the designated competition timezone using Intl.
 */
export function formatDateTimeInTimezone(
  dateInput: Date | string,
  timeZone: string = 'Africa/Tunis',
  locale: string = 'en-US',
  options: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZoneName: 'short',
  }
): string {
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  return new Intl.DateTimeFormat(locale, { ...options, timeZone }).format(date);
}

/**
 * Calculates countdown remaining from `now` to `deadline`.
 */
export function getTimeRemaining(
  deadlineInput: Date | string,
  nowInput: Date = new Date()
): TimeRemaining {
  const deadline =
    typeof deadlineInput === 'string' ? new Date(deadlineInput) : deadlineInput;
  const total = deadline.getTime() - nowInput.getTime();

  if (total <= 0) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      totalMilliseconds: 0,
      isPast: true,
    };
  }

  const seconds = Math.floor((total / 1000) % 60);
  const minutes = Math.floor((total / 1000 / 60) % 60);
  const hours = Math.floor((total / (1000 * 60 * 60)) % 24);
  const days = Math.floor(total / (1000 * 60 * 60 * 24));

  return {
    days,
    hours,
    minutes,
    seconds,
    totalMilliseconds: total,
    isPast: false,
  };
}

/**
 * Ensures a date is formatted as an ISO 8601 UTC string.
 */
export function toCanonicalUtcIso(dateInput: Date | string): string {
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  return date.toISOString();
}
