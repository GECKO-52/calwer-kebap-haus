import { describe, it, expect } from 'vitest';
import { formatEur } from '../shared/formatters';

describe('formatEur — pure formatter', () => {
  it('0 Cent → "0,00 €"', () => {
    // Intl emits a non-breaking space between amount and currency symbol (U+00A0).
    expect(formatEur(0)).toBe('0,00\u00a0€');
  });

  it('1250 Cent → "12,50 €"', () => {
    expect(formatEur(1250)).toBe('12,50\u00a0€');
  });

  it('999999 Cent → "9.999,99 €" (mit Tausender-Punkt)', () => {
    expect(formatEur(999999)).toBe('9.999,99\u00a0€');
  });
});
