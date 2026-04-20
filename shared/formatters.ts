/**
 * Display-Formatter für monetäre + numerische Werte. Pure, keine Side-Effects.
 * Locale ist hardcoded 'de-DE' — wenn später i18n kommt, ein param ergänzen.
 */

const eurFormatter = new Intl.NumberFormat('de-DE', {
  style: 'currency',
  currency: 'EUR',
  minimumFractionDigits: 2,
});

/**
 * Formatiert einen Cent-Integer als deutschen Euro-String.
 * 0 → "0,00 €", 1250 → "12,50 €", 999999 → "9.999,99 €".
 */
export function formatEur(cents: number): string {
  return eurFormatter.format(cents / 100);
}
