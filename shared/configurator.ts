/**
 * Configurator Engine (Slice 1, Phase C) — fachliche Logik für Selection-State,
 * Varianten/Extras-Klassifikation, Display-Preis-Ableitung und Cart-Item-Konstruktion.
 *
 * Diese Engine ist bewusst eine dünne, fachliche Schicht ÜBER demselben Contract, den
 * `shared/order-validation.ts` serverseitig für die autoritative Preis-Untergrenze
 * nutzt (`CatalogProduct.variants`, `isOptionVariant`-Konvention: Namen, die mit
 * "mit "/"ohne " beginnen, sind Zusatz-Optionen; alles andere ist eine Größe/Variante
 * mit eigenständigem Absolutpreis). Keine neue, parallele Preisarchitektur — nur eine
 * Wiederverwendung desselben Katalog-Shapes für die Client-seitige Sofortanzeige.
 *
 * WICHTIG: computeUnitPrice/buildCartItemConfig liefern den DISPLAY-Preis. Die
 * serverseitige validateOrder()/minUnitPrice()-Prüfung bleibt die alleinige Autorität
 * beim Checkout — der Client darf hier nie mehr als ein Preisgefühl liefern.
 */

export interface ConfiguratorProduct {
  basePrice: number;
  variants: { name: string; price: number }[] | null;
}

export interface Selection {
  variant: string | null;
  extras: string[];
  quantity: number;
}

export interface SelectionValidation {
  ok: boolean;
  invalidVariant: boolean;
  invalidExtras: string[];
}

export interface CartItemConfig {
  variant: string | null;
  extras: string[];
  unitPrice: number;
}

export const MAX_LINE_QUANTITY = 50; // muss mit OrderLineSchema (shared/order-validation.ts) übereinstimmen

const isOptionVariant = (name: string) => /^(mit|ohne)\s/i.test(name.trim());

export function sizeVariants(p: ConfiguratorProduct): { name: string; price: number }[] {
  return (p.variants ?? []).filter(v => !isOptionVariant(v.name));
}

export function optionVariants(p: ConfiguratorProduct): { name: string; price: number }[] {
  return (p.variants ?? []).filter(v => isOptionVariant(v.name));
}

export function isKnownVariant(p: ConfiguratorProduct, name: string): boolean {
  return sizeVariants(p).some(v => v.name === name);
}

export function isKnownExtra(p: ConfiguratorProduct, name: string): boolean {
  return optionVariants(p).some(v => v.name === name);
}

export function extraPrice(p: ConfiguratorProduct, name: string): number {
  return optionVariants(p).find(v => v.name === name)?.price ?? 0;
}

/** "mit Käse" + 50 -> "mit Käse (+0,50€)"; 0 ct -> kein Suffix. */
export function formatExtraLabel(name: string, price: number): string {
  if (price <= 0) return name;
  const euros = Math.floor(price / 100);
  const cents = price % 100;
  return `${name} (+${euros},${String(cents).padStart(2, '0')}€)`;
}

export function computeUnitPrice(p: ConfiguratorProduct, sel: Pick<Selection, 'variant' | 'extras'>): number {
  const sizes = sizeVariants(p);
  const base = sel.variant != null ? sizes.find(v => v.name === sel.variant)?.price ?? p.basePrice : p.basePrice;
  const extrasTotal = sel.extras.reduce((sum, name) => sum + extraPrice(p, name), 0);
  return base + extrasTotal;
}

/**
 * Ungültige/entfernte Varianten und Extras werden erkannt statt still akzeptiert.
 * Eine gewählte Variante muss IMMER unter den Größen-Varianten des Produkts zu finden
 * sein — auch wenn das Produkt (inzwischen) gar keine Größen mehr anbietet (sizes=[]),
 * ist eine trotzdem gesetzte Variante ungültig, nicht automatisch "egal".
 */
export function validateSelection(p: ConfiguratorProduct, sel: Pick<Selection, 'variant' | 'extras'>): SelectionValidation {
  const sizes = sizeVariants(p);
  const invalidVariant = sel.variant != null && !sizes.some(v => v.name === sel.variant);
  const invalidExtras = sel.extras.filter(name => !isKnownExtra(p, name));
  return { ok: !invalidVariant && invalidExtras.length === 0, invalidVariant, invalidExtras };
}

export class ConfiguratorValidationError extends Error {
  constructor(public validation: SelectionValidation) {
    super(`Ungültige Konfiguration: ${JSON.stringify(validation)}`);
    this.name = 'ConfiguratorValidationError';
  }
}

/** Wirft statt still zu akzeptieren, wenn Variante/Extra nicht (mehr) im Katalog existieren. */
export function buildCartItemConfig(p: ConfiguratorProduct, sel: Selection): CartItemConfig {
  const validation = validateSelection(p, sel);
  if (!validation.ok) throw new ConfiguratorValidationError(validation);
  return {
    variant: sel.variant,
    extras: sel.extras.map(name => formatExtraLabel(name, extraPrice(p, name))),
    unitPrice: computeUnitPrice(p, sel),
  };
}

const PRICE_SUFFIX = /\s*\(\+\d+,\d{2}€\)\s*$/;

/** "mit Käse (+0,50€)" -> "mit Käse" — Umkehrung von formatExtraLabel, für Reorder. */
export function stripPriceSuffix(label: string): string {
  return label.replace(PRICE_SUFFIX, '').trim();
}

export interface HistoricCartItem {
  id: number;
  name: string;
  price: number;
  imageUrl: string | null;
  variant?: string;
  extras?: string[];
}

export interface CurrentCatalogEntry extends ConfiguratorProduct {
  id: number;
  name: string;
  isAvailable: boolean;
}

export interface ReorderResolution {
  ok: boolean;
  reason?: 'product-unavailable' | 'invalid-selection';
  priceChanged?: boolean;
  item?: { id: number; name: string; price: number; imageUrl: string | null; variant?: string; extras?: string[] };
}

/**
 * Phase F (Slice 1): historische Order ist nur Referenz. Lädt den aktuellen Katalog-
 * Eintrag, validiert Variante/Extras gegen den HEUTIGEN Stand und bestimmt den Preis
 * neu — übernimmt NIE blind den historischen `price`. Entfernte Produkte/Varianten/
 * Extras werden erkannt statt still akzeptiert (Phase I: keine Silent Corruption).
 */
export function resolveReorderItem(historic: HistoricCartItem, current: CurrentCatalogEntry | undefined): ReorderResolution {
  if (!current || !current.isAvailable) return { ok: false, reason: 'product-unavailable' };

  const rawExtras = (historic.extras ?? []).map(stripPriceSuffix);
  const selection = { variant: historic.variant ?? null, extras: rawExtras };
  const validation = validateSelection(current, selection);
  if (!validation.ok) return { ok: false, reason: 'invalid-selection' };

  const cfg = buildCartItemConfig(current, { ...selection, quantity: 1 });
  return {
    ok: true,
    priceChanged: cfg.unitPrice !== historic.price,
    item: {
      id: current.id,
      name: current.name,
      price: cfg.unitPrice,
      imageUrl: historic.imageUrl,
      variant: cfg.variant ?? undefined,
      extras: cfg.extras.length ? cfg.extras : undefined,
    },
  };
}

export function isValidQuantity(q: number): boolean {
  return Number.isInteger(q) && q >= 1 && q <= MAX_LINE_QUANTITY;
}

/** Bringt jede Eingabe (negativ, 0, NaN, Infinity, Dezimalzahl, Riesenwert) in einen definierten, gültigen Bereich. */
export function clampQuantity(q: number): number {
  if (!Number.isFinite(q)) return 1;
  return Math.min(MAX_LINE_QUANTITY, Math.max(1, Math.trunc(q)));
}
