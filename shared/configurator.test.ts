import { describe, expect, it } from 'vitest';
import {
  sizeVariants,
  optionVariants,
  isKnownVariant,
  isKnownExtra,
  extraPrice,
  formatExtraLabel,
  stripPriceSuffix,
  computeUnitPrice,
  validateSelection,
  buildCartItemConfig,
  ConfiguratorValidationError,
  isValidQuantity,
  clampQuantity,
  MAX_LINE_QUANTITY,
  resolveReorderItem,
  type ConfiguratorProduct,
} from './configurator';
import { LOCAL_PRODUCTS } from '../server/menu-data';

// Slice 1, Phase B (Acceptance Tests First): diese Tests beschreiben das gewünschte
// Verhalten der neuen Configurator Engine, bevor ProductCard.tsx/die 5 Dialoge darauf
// umgestellt werden (Phase C). Sie dürfen beim ersten Lauf fehlschlagen (RED), solange
// das Modul noch nicht existiert bzw. unvollständig ist.

const doener: ConfiguratorProduct = {
  basePrice: 900,
  variants: [
    { name: 'ohne Zwiebeln', price: 0 },
    { name: 'mit Käse', price: 50 },
    { name: 'mit Schafskäse', price: 100 },
  ],
};

const pizza: ConfiguratorProduct = {
  basePrice: 700,
  variants: [
    { name: 'Ø 26cm', price: 700 },
    { name: 'Ø 30cm', price: 900 },
  ],
};

const calzone: ConfiguratorProduct = {
  basePrice: 1150,
  variants: [
    { name: 'mit Knoblauch', price: 100 },
    { name: 'mit Oliven', price: 100 },
    { name: 'mit Ei', price: 50 },
  ],
};

const salat: ConfiguratorProduct = { basePrice: 700, variants: null };

describe('Variants/Extras-Klassifikation (mit/ohne = Option, Rest = Größe)', () => {
  it('trennt Größen- von Options-Variants', () => {
    expect(sizeVariants(pizza).map(v => v.name)).toEqual(['Ø 26cm', 'Ø 30cm']);
    expect(optionVariants(doener).map(v => v.name)).toEqual(['ohne Zwiebeln', 'mit Käse', 'mit Schafskäse']);
  });
  it('Produkt ohne variants hat weder Größen noch Extras', () => {
    expect(sizeVariants(salat)).toEqual([]);
    expect(optionVariants(salat)).toEqual([]);
  });
});

describe('Variante auswählen', () => {
  it('bekannte Größe wird akzeptiert', () => expect(isKnownVariant(pizza, 'Ø 30cm')).toBe(true));
  it('unbekannte/entfernte Größe wird NICHT still akzeptiert', () => expect(isKnownVariant(pizza, 'Ø 50cm')).toBe(false));
});

describe('Extra hinzufügen/entfernen', () => {
  it('bekanntes Extra wird akzeptiert', () => expect(isKnownExtra(doener, 'mit Käse')).toBe(true));
  it('unbekanntes Extra wird NICHT still akzeptiert', () => expect(isKnownExtra(doener, 'mit Trüffel')).toBe(false));
  it('extraPrice liefert den Katalogpreis, unbekannte Namen 0', () => {
    expect(extraPrice(doener, 'mit Käse')).toBe(50);
    expect(extraPrice(doener, 'mit Trüffel')).toBe(0);
  });
});

describe('Angezeigter Preis reagiert korrekt', () => {
  it('Basis ohne Auswahl', () => expect(computeUnitPrice(doener, { variant: null, extras: [] })).toBe(900));
  it('Größe ersetzt Basis (Pizza)', () => expect(computeUnitPrice(pizza, { variant: 'Ø 30cm', extras: [] })).toBe(900));
  it('Extra wird addiert', () => expect(computeUnitPrice(doener, { variant: null, extras: ['mit Käse'] })).toBe(950));
  it('mehrere Extras summieren sich', () => expect(computeUnitPrice(doener, { variant: null, extras: ['mit Käse', 'mit Schafskäse'] })).toBe(1050));
  it('Entfernen eines Extras reduziert den Preis wieder (Re-Berechnung, kein Zustand)', () => {
    expect(computeUnitPrice(doener, { variant: null, extras: ['mit Käse', 'mit Schafskäse'] })).toBe(1050);
    expect(computeUnitPrice(doener, { variant: null, extras: ['mit Käse'] })).toBe(950);
  });
  it('Calzone "mit Knoblauch" kostet produktspezifisch 1,00€ (Slice-1-Fix)', () =>
    expect(computeUnitPrice(calzone, { variant: null, extras: ['mit Knoblauch'] })).toBe(1250));
});

describe('stripPriceSuffix (Reorder: historische, formatierte Extras wieder auf rohe Namen zurückführen)', () => {
  it('entfernt den Preis-Suffix', () => expect(stripPriceSuffix('mit Käse (+0,50€)')).toBe('mit Käse'));
  it('lässt Namen ohne Suffix unverändert', () => expect(stripPriceSuffix('ohne Zwiebeln')).toBe('ohne Zwiebeln'));
  it('rundtrippt mit formatExtraLabel', () => {
    expect(stripPriceSuffix(formatExtraLabel('mit Schafskäse', 100))).toBe('mit Schafskäse');
  });
});

describe('formatExtraLabel', () => {
  it('kostenlose Extras ohne Preis-Suffix', () => expect(formatExtraLabel('ohne Zwiebeln', 0)).toBe('ohne Zwiebeln'));
  it('kostenpflichtige Extras mit Preis-Suffix im Komma-Format', () => expect(formatExtraLabel('mit Käse', 50)).toBe('mit Käse (+0,50€)'));
  it('ganze Euro-Beträge ohne führende Null im Cent-Teil falsch darzustellen', () => expect(formatExtraLabel('mit Schafskäse', 100)).toBe('mit Schafskäse (+1,00€)'));
});

describe('Validierung: ungültige Variante/Extra wird nicht still akzeptiert', () => {
  it('gültige Auswahl ist ok', () => {
    const r = validateSelection(pizza, { variant: 'Ø 30cm', extras: [] });
    expect(r).toMatchObject({ ok: true, invalidVariant: false, invalidExtras: [] });
  });
  it('entfernte/ungültige Variante wird erkannt', () => {
    const r = validateSelection(pizza, { variant: 'Ø 50cm', extras: [] });
    expect(r).toMatchObject({ ok: false, invalidVariant: true });
  });
  it('ungültiges Extra wird erkannt, auch bei sonst gültiger Variante', () => {
    const r = validateSelection(pizza, { variant: 'Ø 30cm', extras: ['mit Trüffel'] });
    expect(r).toMatchObject({ ok: false, invalidExtras: ['mit Trüffel'] });
  });
  it('buildCartItemConfig wirft bei ungültiger Auswahl statt stillschweigend zu akzeptieren', () => {
    expect(() => buildCartItemConfig(doener, { variant: null, extras: ['mit Trüffel'], quantity: 1 })).toThrow(ConfiguratorValidationError);
  });
  it('buildCartItemConfig liefert formatierte Extras + korrekten Preis bei gültiger Auswahl', () => {
    const cfg = buildCartItemConfig(doener, { variant: null, extras: ['mit Käse'], quantity: 2 });
    expect(cfg).toMatchObject({ variant: null, extras: ['mit Käse (+0,50€)'], unitPrice: 950 });
  });
});

describe('Menge: negative/0/sehr hohe Werte werden definiert behandelt (keine Silent Corruption)', () => {
  it('gültige Mengen', () => {
    expect(isValidQuantity(1)).toBe(true);
    expect(isValidQuantity(50)).toBe(true);
  });
  it('0, negativ, nicht-ganzzahlig, über dem Limit sind ungültig', () => {
    expect(isValidQuantity(0)).toBe(false);
    expect(isValidQuantity(-1)).toBe(false);
    expect(isValidQuantity(1.5)).toBe(false);
    expect(isValidQuantity(51)).toBe(false);
    expect(isValidQuantity(Number.NaN)).toBe(false);
    expect(isValidQuantity(Number.POSITIVE_INFINITY)).toBe(false);
  });
  it('clampQuantity bringt jeden Wert in einen gültigen, definierten Bereich', () => {
    expect(clampQuantity(0)).toBe(1);
    expect(clampQuantity(-5)).toBe(1);
    expect(clampQuantity(3.7)).toBe(3);
    expect(clampQuantity(99999)).toBe(MAX_LINE_QUANTITY);
    expect(clampQuantity(Number.NaN)).toBe(1);
  });
});

describe('resolveReorderItem — Phase F: kein blindes Wiederverwenden historischer Preise', () => {
  const catalogDoener = { id: 1, name: 'Döner', basePrice: 900, isAvailable: true, variants: doener.variants };
  const historic = { id: 1, name: 'Döner', price: 800, imageUrl: '/d.jpg', variant: undefined, extras: ['mit Käse (+0,50€)'] };

  it('bestimmt den Preis neu aus dem aktuellen Katalog statt den historischen Preis zu übernehmen', () => {
    const r = resolveReorderItem(historic, catalogDoener);
    expect(r.ok).toBe(true);
    expect(r.item?.price).toBe(950); // 900 (aktueller Basispreis) + 50 (mit Käse) statt historisch 800
    expect(r.priceChanged).toBe(true);
  });

  it('Produkt nicht mehr im Katalog oder nicht verfügbar → kein stilles Übernehmen', () => {
    expect(resolveReorderItem(historic, undefined)).toMatchObject({ ok: false, reason: 'product-unavailable' });
    expect(resolveReorderItem(historic, { ...catalogDoener, isAvailable: false })).toMatchObject({ ok: false, reason: 'product-unavailable' });
  });

  it('entfernte/ungültige Variante oder Extra werden erkannt, nicht still akzeptiert', () => {
    const historicInvalidExtra = { ...historic, extras: ['mit Trüffel (+5,00€)'] };
    expect(resolveReorderItem(historicInvalidExtra, catalogDoener)).toMatchObject({ ok: false, reason: 'invalid-selection' });

    const historicInvalidVariant = { ...historic, extras: [], variant: 'XXL (gibt es nicht mehr)' };
    expect(resolveReorderItem(historicInvalidVariant, catalogDoener)).toMatchObject({ ok: false, reason: 'invalid-selection' });
  });

  it('unveränderter Preis wird korrekt als unverändert markiert', () => {
    const historicUnchanged = { id: 1, name: 'Döner', price: 950, imageUrl: null, extras: ['mit Käse (+0,50€)'] };
    const r = resolveReorderItem(historicUnchanged, catalogDoener);
    expect(r).toMatchObject({ ok: true, priceChanged: false });
  });
});

describe('Bestehende reale Produktkategorien bleiben berechenbar (kein Werfen, plausibler Preis)', () => {
  for (const prod of LOCAL_PRODUCTS as Array<{ name: string; basePrice: number; variants: { name: string; price: number }[] | null }>) {
    it(`${prod.name}: Basispreis ohne Auswahl wirft nicht und ist korrekt`, () => {
      expect(() => computeUnitPrice(prod, { variant: null, extras: [] })).not.toThrow();
      expect(computeUnitPrice(prod, { variant: null, extras: [] })).toBe(prod.basePrice);
    });
    it(`${prod.name}: jede echte Variante/jedes echte Extra wird als gültig erkannt`, () => {
      for (const v of prod.variants ?? []) {
        const isOption = /^(mit|ohne)\s/i.test(v.name);
        if (isOption) {
          expect(isKnownExtra(prod, v.name)).toBe(true);
          expect(validateSelection(prod, { variant: null, extras: [v.name] }).ok).toBe(true);
        } else {
          expect(isKnownVariant(prod, v.name)).toBe(true);
          expect(validateSelection(prod, { variant: v.name, extras: [] }).ok).toBe(true);
        }
      }
    });
  }
});
