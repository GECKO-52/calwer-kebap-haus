import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, ShopSettingsSchema, isOpenAt, nextOpenAt, toPublicConfig } from './settings';

// 2026-09-29 ist ein Dienstag; Berlin = UTC+2 (Sommerzeit)
const at = (iso: string) => new Date(iso);

describe('Öffnungszeiten (Europe/Berlin)', () => {
  const h = DEFAULT_SETTINGS.openingHours; // täglich 10–22
  it('offen um 12:00 Berliner Zeit', () => expect(isOpenAt(h, at('2026-09-29T10:00:00Z'))).toBe(true));
  it('geschlossen um 22:00 (Schlusszeit exklusiv)', () => expect(isOpenAt(h, at('2026-09-29T20:00:00Z'))).toBe(false));
  it('geschlossen um 09:59', () => expect(isOpenAt(h, at('2026-09-29T07:59:00Z'))).toBe(false));
  it('Winterzeit korrekt (UTC+1)', () => expect(isOpenAt(h, at('2026-12-01T09:30:00Z'))).toBe(true));

  it('Slot über Mitternacht (18–02) gilt auch am Folgetag bis 02:00', () => {
    const late = Array.from({ length: 7 }, () => [{ open: '18:00', close: '02:00' }]);
    expect(isOpenAt(late, at('2026-09-29T23:30:00Z'))).toBe(true); // Mi 01:30
    expect(isOpenAt(late, at('2026-09-30T00:30:00Z'))).toBe(false); // Mi 02:30
  });

  it('Ruhetag wird respektiert', () => {
    const hours = DEFAULT_SETTINGS.openingHours.map((d, i) => (i === 2 ? [] : d)); // Dienstag zu
    expect(isOpenAt(hours, at('2026-09-29T10:00:00Z'))).toBe(false);
    expect(nextOpenAt(hours, at('2026-09-29T10:00:00Z'))?.toISOString()).toBe('2026-09-30T08:00:00.000Z');
  });
});

describe('Validierung', () => {
  it('Defaults sind gültig', () => expect(ShopSettingsSchema.safeParse(DEFAULT_SETTINGS).success).toBe(true));
  it('negative Beträge abgelehnt', () =>
    expect(ShopSettingsSchema.safeParse({ ...DEFAULT_SETTINGS, minOrderCents: -1 }).success).toBe(false));
  it('Kommabeträge in Cent abgelehnt', () =>
    expect(ShopSettingsSchema.safeParse({ ...DEFAULT_SETTINGS, deliveryFeeCents: 1.5 }).success).toBe(false));
  it('ETA max < min abgelehnt', () =>
    expect(ShopSettingsSchema.safeParse({ ...DEFAULT_SETTINGS, etaMinMinutes: 50, etaMaxMinutes: 40 }).success).toBe(false));
  it('ungültige Uhrzeit abgelehnt', () =>
    expect(ShopSettingsSchema.safeParse({ ...DEFAULT_SETTINGS, openingHours: DEFAULT_SETTINGS.openingHours.map(() => [{ open: '25:00', close: '22:00' }]) }).success).toBe(false));
});

describe('Öffentliche Konfiguration', () => {
  it('Lieferung aus bei Notschalter, Abholung bleibt', () => {
    const c = toPublicConfig({ ...DEFAULT_SETTINGS, deliveryPaused: true }, 'v1', at('2026-09-29T10:00:00Z'));
    expect(c.deliveryAvailable).toBe(false);
    expect(c.orderingAvailable).toBe(true);
    expect(c.deliveryArea.maxRouteKm).toBe(14);
  });
});
