import { describe, expect, it } from 'vitest';
import { LOCAL_PRODUCTS } from '../server/menu-data';
import { minUnitPrice, PAID_EXTRAS_MIN_CENTS } from './order-validation';

/**
 * Regressionsschutz gegen Fehlablehnungen: für jedes echte Produkt muss der
 * Preis, den der Client berechnet, ≥ der Server-Untergrenze sein.
 */
describe('Echter Katalog: Client-Preis ≥ Server-Untergrenze', () => {
  for (const p of LOCAL_PRODUCTS as any[]) {
    it(`${p.name}`, () => {
      const cat = { id: p.id, name: p.name, basePrice: p.basePrice, isAvailable: true, variants: p.variants };
      // ohne Auswahl
      expect(p.basePrice).toBeGreaterThanOrEqual(minUnitPrice(cat, null, []));
      for (const v of p.variants ?? []) {
        const isOption = /^(mit|ohne)\s/.test(v.name);
        if (isOption) {
          // Option gewählt (ProductCard: Basis + Optionspreis, Name ohne Suffix)
          expect(p.basePrice + v.price).toBeGreaterThanOrEqual(minUnitPrice(cat, null, [v.name]));
        } else {
          // Größe gewählt, dazu jedes kostenpflichtige Extra mit Suffix (Pizza-Dialog)
          for (const [name, price] of Object.entries(PAID_EXTRAS_MIN_CENTS)) {
            const suffix = ` (+${(price / 100).toFixed(2).replace('.', ',')}€)`;
            expect(v.price + price).toBeGreaterThanOrEqual(minUnitPrice(cat, v.name, [name + suffix]));
          }
        }
      }
    });
  }
});
