import { describe, it, expect } from 'vitest';
import { formatRelativeTime } from '../shared/relativeTime';

describe('formatRelativeTime — Intl-based relative time in de-DE', () => {
  const NOW = new Date('2026-04-20T15:00:00Z');

  it('returns "gerade eben" für <45 Sekunden', () => {
    const date = new Date(NOW.getTime() - 30 * 1000);
    expect(formatRelativeTime(date, NOW)).toBe('gerade eben');
  });

  it('formatiert Minuten korrekt', () => {
    const date = new Date(NOW.getTime() - 3 * 60 * 1000);
    // Intl-Output kann "Min." oder "Minuten" sein — wir testen Semantik.
    const result = formatRelativeTime(date, NOW);
    expect(result).toMatch(/3\s*Min/);
    expect(result).toContain('vor');
  });

  it('formatiert Stunden korrekt', () => {
    const date = new Date(NOW.getTime() - 2 * 60 * 60 * 1000);
    const result = formatRelativeTime(date, NOW);
    expect(result).toMatch(/2\s*Std/);
    expect(result).toContain('vor');
  });

  it('"gestern HH:MM" bei -24h', () => {
    const date = new Date(NOW.getTime() - 24 * 60 * 60 * 1000);
    const result = formatRelativeTime(date, NOW);
    expect(result).toMatch(/^gestern /);
    expect(result).toMatch(/\d{2}:\d{2}$/);
  });

  it('Tage 2-6 als relative', () => {
    const date = new Date(NOW.getTime() - 3 * 24 * 60 * 60 * 1000);
    const result = formatRelativeTime(date, NOW);
    expect(result).toMatch(/vor.*3.*Tag/);
  });

  it('absolutes Datum bei >7 Tagen', () => {
    const date = new Date(NOW.getTime() - 10 * 24 * 60 * 60 * 1000);
    const result = formatRelativeTime(date, NOW);
    // Format: "10.04., 15:00" oder ähnlich — de-DE mit . als Trenner
    expect(result).toMatch(/\d{2}\.\d{2}\./);
    expect(result).toMatch(/\d{2}:\d{2}/);
  });

  it('Zukunft: "in N Min." bei positivem Diff', () => {
    const date = new Date(NOW.getTime() + 5 * 60 * 1000);
    const result = formatRelativeTime(date, NOW);
    expect(result).toMatch(/^in /);
    expect(result).toMatch(/5\s*Min/);
  });
});
