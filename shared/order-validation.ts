import { z } from 'zod';
import { computeDeliveryFee, isOpenAt, type ShopSettings } from './settings';

/**
 * Serverseitige Bestellprüfung – der Server glaubt dem Browser keine Summen.
 *
 * Stufe 1 (dieses Modul): Summen, Liefergebühr, Mindestbestellwert, Öffnung,
 * Notschalter, Verfügbarkeit und eine Preis-Untergrenze pro Position werden
 * serverseitig berechnet. Die Untergrenze ist bewusst so gebaut, dass echte
 * Bestellungen nie fälschlich abgelehnt werden (kein Freitag-Abend-Ausfall),
 * Manipulationen nach unten (0-€-Pizza, gestrichene Aufpreise) aber scheitern.
 *
 * Stufe 2 (geplant): strukturierte Warenkorb-Positionen mit Options-IDs aus
 * einem zentralen, im Admin pflegbaren Options-Katalog → exakter Preis.
 */

export const ORDER_ERROR = {
  INVALID_INPUT: 'INVALID_INPUT',
  BELOW_MIN_ORDER: 'BELOW_MIN_ORDER',
  OUTSIDE_DELIVERY_AREA: 'OUTSIDE_DELIVERY_AREA',
  STORE_CLOSED: 'STORE_CLOSED',
  ORDERING_PAUSED: 'ORDERING_PAUSED',
  DELIVERY_PAUSED: 'DELIVERY_PAUSED',
  PRICE_CHANGED: 'PRICE_CHANGED',
  PRODUCT_UNAVAILABLE: 'PRODUCT_UNAVAILABLE',
  DUPLICATE_SUBMIT: 'DUPLICATE_SUBMIT',
  TEMPORARILY_UNAVAILABLE: 'TEMPORARILY_UNAVAILABLE',
} as const;
export type OrderErrorCode = (typeof ORDER_ERROR)[keyof typeof ORDER_ERROR];

const text = (max: number) => z.string().trim().max(max);

export const OrderLineSchema = z.object({
  productId: z.number().int().positive(),
  productName: text(120).optional(),
  quantity: z.number().int().min(1).max(50),
  priceAtOrder: z.number().int().min(0).max(100_000),
  variant: text(120).nullish(),
  extras: z.array(text(400)).max(40).optional(),
});

export const OrderInputSchema = z
  .object({
    customerName: text(100).min(2),
    customerEmail: z.string().trim().email().max(200).optional().or(z.literal('')),
    customerPhone: z.string().trim().regex(/^\+?[0-9 ()/-]{6,25}$/, 'Telefonnummer ungültig'),
    // P0 Order Type Integrity (2026-11-15): KEIN .default('delivery') mehr. Ein
    // fehlendes/ungültiges orderType wurde vorher still zu 'delivery' — genau das
    // hatte die Abholbestellung des Owners kaputt gemacht (client vergaß das Feld,
    // Server nahm Lieferung an, verlangte dann eine nie ausgefüllte Lieferadresse).
    // Jetzt: fehlendes Feld → Zod lehnt mit 400 ab, keine stille Annahme.
    orderType: z.enum(['delivery', 'pickup']),
    deliveryStreet: text(120),
    deliveryHouseNumber: text(20),
    deliveryFloor: text(60).optional(),
    deliveryPostalCode: z.string().trim().regex(/^\d{5}$/).or(z.literal('')),
    deliveryCity: text(80),
    deliveryNotes: text(500).optional(),
    paymentMethod: z.enum(['cash', 'paypal']),
    items: z.array(OrderLineSchema).min(1).max(50),
    idempotencyKey: z.string().uuid().optional(),
    // Vom Client gesendete Summen werden ignoriert (nur zum Vergleich geloggt).
    totalAmount: z.number().optional(),
    deliveryFee: z.number().optional(),
  })
  .superRefine((o, ctx) => {
    if (o.orderType === 'delivery') {
      for (const k of ['deliveryStreet', 'deliveryHouseNumber', 'deliveryCity'] as const) {
        if (!o[k]) ctx.addIssue({ code: 'custom', path: [k], message: 'Pflichtfeld für Lieferung' });
      }
      if (!o.deliveryPostalCode) ctx.addIssue({ code: 'custom', path: ['deliveryPostalCode'], message: 'Pflichtfeld für Lieferung' });
    }
  });

export type OrderInput = z.infer<typeof OrderInputSchema>;

/**
 * Kostenpflichtige Extras aus den Konfigurations-Dialogen (niedrigster Preis je
 * Name über alle Produktgruppen). Übergangslösung bis Stufe 2 – dann liegt der
 * Katalog nur noch hier und die Dialoge importieren ihn.
 */
export const PAID_EXTRAS_MIN_CENTS: Record<string, number> = {
  'mit Ananas': 100, 'mit Artischocken': 100, 'mit Broccoli': 100, 'mit Champignons': 100,
  'mit Dönerfleisch': 100, 'mit Ei': 50, 'mit Feta': 100, 'mit Gorgonzola': 100,
  'mit Kapern': 100, 'mit Knoblauchwurst, türkisch': 100, 'mit Käse': 50, 'mit Käse, extra': 50,
  'mit Mais': 100, 'mit Mozzarella': 100, 'mit Oliven': 100, 'mit Paprika': 100,
  'mit Peperoni': 100, 'mit Putenschinken': 100, 'mit Rucola': 100, 'mit Sardellen': 100,
  'mit Sauce Hollandaise': 100, 'mit Schafskäse': 100, 'mit Spinat': 100, 'mit Thunfisch': 100,
  'mit Tomaten': 100, 'mit Truthahnsalami': 100, 'mit Zwiebeln': 100,
};

export interface CatalogProduct {
  id: number;
  name: string;
  basePrice: number;
  isAvailable: boolean;
  variants: { name: string; price: number }[] | null;
}

const isOptionVariant = (n: string) => /^(mit|ohne)\s/i.test(n.trim());
const SUFFIX = /\s*\(\+(\d+),(\d{2})\s*€\)/;

/** Preis-Untergrenze einer Position in Cent (siehe Modul-Kommentar). */
export function minUnitPrice(p: CatalogProduct, variant: string | null | undefined, extras: string[] = []): number {
  const sizes = (p.variants ?? []).filter(v => !isOptionVariant(v.name));
  const chosen = variant ? sizes.find(v => v.name === variant) : undefined;
  const floor = chosen ? chosen.price : Math.min(p.basePrice, ...sizes.map(v => v.price));

  const productOption = new Map((p.variants ?? []).filter(v => isOptionVariant(v.name)).map(v => [v.name, v.price]));
  const names = Array.from(new Set([...Object.keys(PAID_EXTRAS_MIN_CENTS), ...Array.from(productOption.keys())]))
    .sort((a, b) => b.length - a.length);

  let extrasMin = 0;
  for (const raw of extras) {
    let rest = raw;
    // 1) jede bekannte Option: mindestens ihr Katalogpreis, auch ohne Preis-Suffix
    for (const name of names) {
      const re = new RegExp(`${escapeRe(name)}(?=$|[,)(\\s])(\\s*\\(\\+(\\d+),(\\d{2})\\s*€\\))?`, 'g');
      rest = rest.replace(re, (_m, _suffix, eur, ct) => {
        const catalog = productOption.get(name) ?? PAID_EXTRAS_MIN_CENTS[name] ?? 0;
        const stated = eur !== undefined ? Number(eur) * 100 + Number(ct) : 0;
        extrasMin += Math.max(catalog, stated);
        return '';
      });
    }
    // 2) übrige Aufpreise mit Suffix (unbekannte Namen) zählen wie angegeben
    let m: RegExpExecArray | null;
    const g = new RegExp(SUFFIX.source, 'g');
    while ((m = g.exec(rest))) extrasMin += Number(m[1]) * 100 + Number(m[2]);
  }
  return floor + extrasMin;
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export interface PricedLine {
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  variant: string | null;
  extras: string[] | null;
}

export type ValidationResult =
  | { ok: true; lines: PricedLine[]; subtotal: number; deliveryFee: number; total: number }
  | { ok: false; status: number; code: OrderErrorCode; message: string; details?: unknown };

const fail = (status: number, code: OrderErrorCode, message: string, details?: unknown): ValidationResult =>
  ({ ok: false, status, code, message, details });

export function validateOrder(
  input: OrderInput,
  catalog: Map<number, CatalogProduct>,
  settings: ShopSettings,
  now = new Date(),
): ValidationResult {
  if (settings.orderingPaused) return fail(503, ORDER_ERROR.ORDERING_PAUSED, 'Online-Bestellung ist gerade pausiert.');
  if (!isOpenAt(settings.openingHours, now)) return fail(409, ORDER_ERROR.STORE_CLOSED, 'Wir haben gerade geschlossen.');
  if (input.orderType === 'delivery' && settings.deliveryPaused) {
    return fail(409, ORDER_ERROR.DELIVERY_PAUSED, 'Lieferung ist gerade pausiert – Abholung ist möglich.');
  }

  const lines: PricedLine[] = [];
  const tooLow: { productId: number; minUnitPrice: number; sent: number }[] = [];
  for (const l of input.items) {
    const p = catalog.get(l.productId);
    if (!p || !p.isAvailable) {
      return fail(409, ORDER_ERROR.PRODUCT_UNAVAILABLE, `${l.productName ?? 'Ein Produkt'} ist nicht verfügbar.`, { productId: l.productId });
    }
    const min = minUnitPrice(p, l.variant, l.extras);
    if (l.priceAtOrder < min) tooLow.push({ productId: l.productId, minUnitPrice: min, sent: l.priceAtOrder });
    lines.push({
      productId: p.id,
      productName: p.name, // Name vom Server, nicht vom Browser
      quantity: l.quantity,
      unitPrice: l.priceAtOrder,
      totalPrice: l.priceAtOrder * l.quantity,
      variant: l.variant ?? null,
      extras: l.extras?.length ? l.extras : null,
    });
  }
  if (tooLow.length) {
    return fail(409, ORDER_ERROR.PRICE_CHANGED, 'Preise haben sich geändert. Bitte Warenkorb prüfen.', { lines: tooLow });
  }

  const subtotal = lines.reduce((s, l) => s + l.totalPrice, 0);
  let deliveryFee = 0;
  if (input.orderType === 'delivery') {
    if (subtotal < settings.minOrderCents) {
      return fail(409, ORDER_ERROR.BELOW_MIN_ORDER, 'Mindestbestellwert für Lieferung nicht erreicht.', {
        minOrderCents: settings.minOrderCents, subtotal,
      });
    }
    deliveryFee = computeDeliveryFee(settings, subtotal);
  }
  return { ok: true, lines, subtotal, deliveryFee, total: subtotal + deliveryFee };
}
