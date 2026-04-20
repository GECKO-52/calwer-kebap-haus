/**
 * Format a Date relative to "now" in German, e.g. "vor 3 Min.",
 * "vor 2 Std.", "gestern 18:45", "vor 4 Tagen", "12.04., 18:45".
 *
 * Uses native Intl.RelativeTimeFormat (available in Node 18+ and all
 * modern browsers) — no dayjs/date-fns/moment dependency needed.
 *
 * @param date  The date to describe (e.g. order.createdAt).
 * @param now   Reference date. Injectable for deterministic tests.
 *              Defaults to new Date().
 */
export function formatRelativeTime(date: Date, now: Date = new Date()): string {
  const diffMs = date.getTime() - now.getTime();
  const diffSec = Math.round(diffMs / 1000);
  const absSec = Math.abs(diffSec);

  const rtf = new Intl.RelativeTimeFormat('de-DE', {
    numeric: 'always',
    style: 'short',
  });

  // <45 s → human-rounded "gerade eben" instead of "vor 0 Sek." noise
  if (absSec < 45) {
    return 'gerade eben';
  }
  if (absSec < 60 * 60) {
    const minutes = Math.round(diffSec / 60);
    return rtf.format(minutes, 'minute');
  }
  if (absSec < 60 * 60 * 24) {
    const hours = Math.round(diffSec / 3600);
    return rtf.format(hours, 'hour');
  }
  const days = Math.round(diffSec / (3600 * 24));
  const absDays = Math.abs(days);
  if (absDays === 1) {
    return diffSec < 0 ? formatYesterday(date) : formatTomorrow(date);
  }
  if (absDays < 7) {
    return rtf.format(days, 'day');
  }
  // Older than a week: absolute date carries more information for an operator
  // than "vor 12 Tagen" — they can map "12.04., 18:45" to a specific shift.
  return new Intl.DateTimeFormat('de-DE', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function formatYesterday(date: Date): string {
  const time = new Intl.DateTimeFormat('de-DE', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
  return `gestern ${time}`;
}

function formatTomorrow(date: Date): string {
  const time = new Intl.DateTimeFormat('de-DE', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
  return `morgen ${time}`;
}
