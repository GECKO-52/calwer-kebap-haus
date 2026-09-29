import { describe, expect, it } from 'vitest';
import { minUnitPrice, validateOrder, OrderInputSchema, type CatalogProduct } from './order-validation';
import { DEFAULT_SETTINGS } from './settings';

const doener: CatalogProduct = {
  id: 1, name: 'Döner', basePrice: 900, isAvailable: true,
  variants: [{ name: 'ohne Zwiebeln', price: 0 }, { name: 'mit Käse', price: 50 }, { name: 'mit Schafskäse', price: 100 }],
};
const pizza: CatalogProduct = {
  id: 2, name: 'Pizza Margherita', basePrice: 800, isAvailable: true,
  variants: [{ name: 'Ø 26cm', price: 800 }, { name: 'Ø 30cm', price: 1000 }],
};
const menu: CatalogProduct = {
  id: 3, name: 'Menü 1 - Döner', basePrice: 1950, isAvailable: true,
  variants: [{ name: 'Yufka-Variante', price: 100 }],
};
const soldOut: CatalogProduct = { ...doener, id: 9, isAvailable: false };
const catalog = new Map([doener, pizza, menu, soldOut].map(p => [p.id, p]));
const OPEN = new Date('2026-09-29T10:00:00Z'); // Di 12:00 Berlin

describe('minUnitPrice – keine Fehlablehnung echter Bestellungen', () => {
  it('Döner mit Käse (Produkt-Option ohne Suffix) = 950', () =>
    expect(minUnitPrice(doener, 'ohne Zwiebeln', ['mit Käse', 'ohne Zwiebeln'])).toBe(950));
  it('Pizza 30 cm mit Thunfisch-Suffix = 1100', () =>
    expect(minUnitPrice(pizza, 'Ø 30cm', ['mit Thunfisch (+1,00€)', 'mit Knoblauch'])).toBe(1100));
  it('Menü mit verschachtelten Extras (so formatiert ProductCard)', () => {
    const extras = ['Döner 1: Joghurtsauce, mit Käse (+0,50€)', 'Döner 2: Scharfe Sauce, ohne Zwiebeln', 'Pommes', 'Getränk: Cola'];
    expect(minUnitPrice(menu, 'Yufka-Variante', extras)).toBe(100 + 50); // Untergrenze, echter Preis 2000 liegt darüber
  });
  it('„mit Käse, extra“ wird nicht doppelt als „mit Käse“ gezählt', () =>
    expect(minUnitPrice(pizza, null, ['mit Käse, extra (+0,50€)'])).toBe(800 + 50));
});

describe('minUnitPrice – Manipulation wird erkannt', () => {
  it('gestrichener Aufpreis-Suffix zählt trotzdem', () =>
    expect(minUnitPrice(pizza, 'Ø 30cm', ['mit Thunfisch'])).toBe(1100));
  it('zu niedriger Suffix wird auf Katalogpreis angehoben', () =>
    expect(minUnitPrice(pizza, null, ['mit Thunfisch (+0,01€)'])).toBe(900));
});

const base = {
  customerName: 'Test Kunde', customerPhone: '+49 7051 123456', orderType: 'delivery' as const,
  deliveryStreet: 'Marktplatz', deliveryHouseNumber: '1', deliveryPostalCode: '75365', deliveryCity: 'Calw',
  paymentMethod: 'cash' as const,
};
const order = (items: unknown[], extra: object = {}) => OrderInputSchema.parse({ ...base, items, ...extra });

describe('validateOrder', () => {
  it('rechnet Summe und Liefergebühr selbst (ignoriert Client-Summen)', () => {
    const r = validateOrder(order([{ productId: 1, quantity: 2, priceAtOrder: 900 }], { totalAmount: 1, deliveryFee: 0 }), catalog, DEFAULT_SETTINGS, OPEN);
    expect(r).toMatchObject({ ok: true, subtotal: 1800, deliveryFee: 200, total: 2000 });
  });
  it('gratis Lieferung ab Schwelle', () => {
    const r = validateOrder(order([{ productId: 1, quantity: 3, priceAtOrder: 900 }]), catalog, DEFAULT_SETTINGS, OPEN);
    expect(r).toMatchObject({ ok: true, deliveryFee: 0, total: 2700 });
  });
  it('0-€-Pizza → PRICE_CHANGED', () => {
    const r = validateOrder(order([{ productId: 2, quantity: 5, priceAtOrder: 0 }]), catalog, DEFAULT_SETTINGS, OPEN);
    expect(r).toMatchObject({ ok: false, code: 'PRICE_CHANGED' });
  });
  it('unter Mindestbestellwert → BELOW_MIN_ORDER, Abholung erlaubt', () => {
    const one = [{ productId: 1, quantity: 1, priceAtOrder: 900 }];
    expect(validateOrder(order(one), catalog, DEFAULT_SETTINGS, OPEN)).toMatchObject({ ok: false, code: 'BELOW_MIN_ORDER' });
    expect(validateOrder(order(one, { orderType: 'pickup' }), catalog, DEFAULT_SETTINGS, OPEN)).toMatchObject({ ok: true, deliveryFee: 0 });
  });
  it('ausverkauft → PRODUCT_UNAVAILABLE; unbekannte ID ebenso', () => {
    expect(validateOrder(order([{ productId: 9, quantity: 2, priceAtOrder: 900 }]), catalog, DEFAULT_SETTINGS, OPEN)).toMatchObject({ code: 'PRODUCT_UNAVAILABLE' });
    expect(validateOrder(order([{ productId: 999, quantity: 2, priceAtOrder: 900 }]), catalog, DEFAULT_SETTINGS, OPEN)).toMatchObject({ code: 'PRODUCT_UNAVAILABLE' });
  });
  it('geschlossen / pausiert', () => {
    const items = [{ productId: 1, quantity: 2, priceAtOrder: 900 }];
    expect(validateOrder(order(items), catalog, DEFAULT_SETTINGS, new Date('2026-09-29T21:00:00Z'))).toMatchObject({ code: 'STORE_CLOSED' });
    expect(validateOrder(order(items), catalog, { ...DEFAULT_SETTINGS, orderingPaused: true }, OPEN)).toMatchObject({ code: 'ORDERING_PAUSED' });
    expect(validateOrder(order(items), catalog, { ...DEFAULT_SETTINGS, deliveryPaused: true }, OPEN)).toMatchObject({ code: 'DELIVERY_PAUSED' });
  });
  it('Produktname kommt vom Server', () => {
    const r = validateOrder(order([{ productId: 1, productName: 'GRATIS', quantity: 2, priceAtOrder: 900 }]), catalog, DEFAULT_SETTINGS, OPEN);
    expect(r.ok && r.lines[0].productName).toBe('Döner');
  });
  it('Schema: Menge 0, negative Preise und fehlende Adresse abgelehnt', () => {
    expect(OrderInputSchema.safeParse({ ...base, items: [{ productId: 1, quantity: 0, priceAtOrder: 900 }] }).success).toBe(false);
    expect(OrderInputSchema.safeParse({ ...base, items: [{ productId: 1, quantity: 1, priceAtOrder: -5 }] }).success).toBe(false);
    expect(OrderInputSchema.safeParse({ ...base, deliveryStreet: '', items: [{ productId: 1, quantity: 1, priceAtOrder: 900 }] }).success).toBe(false);
  });
});
