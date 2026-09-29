import { z } from 'zod';
import { BUSINESS } from './business';

/**
 * Laden-Einstellungen, die Gecko selbst im Admin pflegt.
 * Einzige Quelle für Mindestbestellwert, Gebühren, Liefergebiet, Lieferzeit
 * und Öffnungszeiten. Alle Geldbeträge in Cent (Integer).
 */
const HHMM = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Format HH:MM');

export const OpeningSlotSchema = z
  .object({ open: HHMM, close: HHMM })
  .refine(s => s.open !== s.close, 'Öffnen und Schließen dürfen nicht gleich sein');

/** Index 0 = Sonntag … 6 = Samstag (wie Date#getDay). Leeres Array = Ruhetag. */
export const OpeningHoursSchema = z.array(z.array(OpeningSlotSchema).max(3)).length(7);

const cents = z.number().int().min(0).max(100_000);

export const ShopSettingsSchema = z
  .object({
    minOrderCents: cents,
    deliveryFeeCents: cents,
    freeDeliveryThresholdCents: cents,
    maxRouteKm: z.number().min(0.5).max(50),
    etaMinMinutes: z.number().int().min(5).max(240),
    etaMaxMinutes: z.number().int().min(5).max(300),
    openingHours: OpeningHoursSchema,
    /** Notschalter: Lieferung vorübergehend aus (Abholung bleibt möglich). */
    deliveryPaused: z.boolean(),
    /** Notschalter: Online-Bestellung komplett aus. */
    orderingPaused: z.boolean(),
  })
  .refine(s => s.etaMaxMinutes >= s.etaMinMinutes, {
    message: 'Maximale Lieferzeit muss ≥ minimale sein',
    path: ['etaMaxMinutes'],
  });

export type ShopSettings = z.infer<typeof ShopSettingsSchema>;

const DAILY_10_22 = [{ open: '10:00', close: '22:00' }];

export const DEFAULT_SETTINGS: ShopSettings = {
  minOrderCents: BUSINESS.MIN_ORDER_CENTS,
  deliveryFeeCents: BUSINESS.DELIVERY_FEE_CENTS,
  freeDeliveryThresholdCents: BUSINESS.FREE_DELIVERY_THRESHOLD_CENTS,
  maxRouteKm: 14,
  etaMinMinutes: 30,
  etaMaxMinutes: 45,
  openingHours: Array.from({ length: 7 }, () => DAILY_10_22.map(s => ({ ...s }))),
  deliveryPaused: false,
  orderingPaused: false,
};

export const SHOP_TIMEZONE = 'Europe/Berlin';

/** Wochentag (0=So) und Minuten seit Mitternacht in Berliner Ortszeit. */
const CLOCK_FMT = new Intl.DateTimeFormat('en-GB', {
  timeZone: SHOP_TIMEZONE, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

export function berlinClock(now: Date): { day: number; minutes: number } {
  const parts = CLOCK_FMT.formatToParts(now);
  const get = (t: string) => parts.find(p => p.type === t)?.value ?? '';
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
  return { day, minutes: Number(get('hour')) * 60 + Number(get('minute')) };
}

const toMin = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

/** Ist der Laden zum Zeitpunkt `now` geöffnet? Unterstützt Slots über Mitternacht. */
export function isOpenAt(hours: ShopSettings['openingHours'], now: Date): boolean {
  const { day, minutes } = berlinClock(now);
  const prev = (day + 6) % 7;
  for (const s of hours[day]) {
    const o = toMin(s.open), c = toMin(s.close);
    if (o < c ? minutes >= o && minutes < c : minutes >= o) return true;
  }
  // Slot vom Vortag, der über Mitternacht läuft (z. B. 18:00–02:00)
  for (const s of hours[prev]) {
    const o = toMin(s.open), c = toMin(s.close);
    if (o > c && minutes < c) return true;
  }
  return false;
}

/** Nächster Öffnungszeitpunkt (auf 5 Min. genau) innerhalb von 8 Tagen, sonst null. */
export function nextOpenAt(hours: ShopSettings['openingHours'], now: Date): Date | null {
  if (isOpenAt(hours, now)) return null;
  const step = 5 * 60_000;
  const start = Math.ceil(now.getTime() / step) * step;
  for (let t = start; t <= now.getTime() + 8 * 86_400_000; t += step) {
    if (isOpenAt(hours, new Date(t))) return new Date(t);
  }
  return null;
}

/** Öffentliche, für Gäste lesbare Konfiguration (Vertrag mit dem Frontend). */
export interface PublicConfig {
  minOrderCents: number;
  deliveryFeeCents: number;
  freeDeliveryThresholdCents: number;
  deliveryArea: { maxRouteKm: number; origin: { label: string } };
  eta: { minMinutes: number; maxMinutes: number; isEstimate: true };
  isOpen: boolean;
  nextOpenAt: string | null;
  deliveryAvailable: boolean;
  orderingAvailable: boolean;
  openingHours: ShopSettings['openingHours'];
  version: string;
  generatedAt: string;
}

export function toPublicConfig(s: ShopSettings, version: string, now = new Date()): PublicConfig {
  const open = isOpenAt(s.openingHours, now);
  const next = nextOpenAt(s.openingHours, now);
  return {
    minOrderCents: s.minOrderCents,
    deliveryFeeCents: s.deliveryFeeCents,
    freeDeliveryThresholdCents: s.freeDeliveryThresholdCents,
    deliveryArea: {
      maxRouteKm: s.maxRouteKm,
      origin: { label: `${BUSINESS.ADDRESS}, ${BUSINESS.POSTAL_CODE} ${BUSINESS.CITY}` },
    },
    eta: { minMinutes: s.etaMinMinutes, maxMinutes: s.etaMaxMinutes, isEstimate: true },
    isOpen: open,
    nextOpenAt: next ? next.toISOString() : null,
    deliveryAvailable: open && !s.orderingPaused && !s.deliveryPaused,
    orderingAvailable: open && !s.orderingPaused,
    openingHours: s.openingHours,
    version,
    generatedAt: now.toISOString(),
  };
}

/**
 * Liefergebühr – EINE Implementierung für Server und Client.
 * freeDeliveryThresholdCents = 0 bedeutet: nie gratis.
 */
export function computeDeliveryFee(
  cfg: Pick<ShopSettings, 'deliveryFeeCents' | 'freeDeliveryThresholdCents'>,
  subtotalCents: number,
): number {
  const free = cfg.freeDeliveryThresholdCents > 0 && subtotalCents >= cfg.freeDeliveryThresholdCents;
  return free ? 0 : cfg.deliveryFeeCents;
}
