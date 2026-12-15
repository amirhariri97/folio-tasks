export type DeadlineStatus = 'overdue' | 'today' | 'upcoming' | 'none';

export interface FormattedDeadline {
  label: string;
  status: DeadlineStatus;
}

const MS_PER_DAY = 86_400_000;

function startOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/**
 * Parses a deadline string (typically YYYY-MM-DD) into a local-midnight Date
 * to avoid UTC timezone off-by-one shifts.
 */
export function parseDeadlineDate(deadline: string | null): Date | null {
  if (!deadline) return null;
  const trimmed = deadline.trim();
  if (!trimmed) return null;

  const isoDateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (isoDateMatch) {
    const year = Number(isoDateMatch[1]);
    const month = Number(isoDateMatch[2]) - 1;
    const day = Number(isoDateMatch[3]);
    const parsed = new Date(year, month, day);
    if (
      parsed.getFullYear() === year &&
      parsed.getMonth() === month &&
      parsed.getDate() === day
    ) {
      return parsed;
    }
    return null;
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  return startOfLocalDay(parsed);
}

function getDayDiffFromToday(deadline: string | null): number | null {
  const target = parseDeadlineDate(deadline);
  if (!target) return null;
  const today = startOfLocalDay(new Date());
  return Math.round((target.getTime() - today.getTime()) / MS_PER_DAY);
}

export function isToday(deadline: string | null): boolean {
  const diff = getDayDiffFromToday(deadline);
  return diff === 0;
}

export function isOverdue(deadline: string | null, completed: boolean): boolean {
  if (completed) return false;
  const diff = getDayDiffFromToday(deadline);
  return diff !== null && diff < 0;
}

export function isUpcoming(deadline: string | null): boolean {
  const diff = getDayDiffFromToday(deadline);
  return diff !== null && diff > 0;
}

export function formatDeadline(deadline: string | null): FormattedDeadline {
  const target = parseDeadlineDate(deadline);
  if (!target) {
    return { label: '', status: 'none' };
  }

  const today = startOfLocalDay(new Date());
  const diff = Math.round((target.getTime() - today.getTime()) / MS_PER_DAY);

  if (diff === 0) {
    return { label: 'Today', status: 'today' };
  }

  if (diff === 1) {
    return { label: 'Tomorrow', status: 'upcoming' };
  }

  if (diff === -1) {
    return { label: 'Yesterday', status: 'overdue' };
  }

  const sameYear = target.getFullYear() === today.getFullYear();
  const formattedShort = new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  }).format(target);

  if (diff < -1) {
    if (diff >= -7) {
      return { label: `${Math.abs(diff)}d ago`, status: 'overdue' };
    }
    return { label: formattedShort, status: 'overdue' };
  }

  if (diff <= 6) {
    const weekday = new Intl.DateTimeFormat(undefined, { weekday: 'short' }).format(target);
    return { label: `${weekday}, ${formattedShort}`, status: 'upcoming' };
  }

  return { label: formattedShort, status: 'upcoming' };
}

export function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function formatTodayHeader(): string {
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(new Date());
}
