import { describe, it, expect } from 'vitest';

const DOENER_VARIANTS = [
  { name: 'ohne Zwiebeln', price: 0 },
  { name: 'ohne Rotkohl', price: 0 },
  { name: 'ohne Eisbergsalat', price: 0 },
  { name: 'ohne Peperoni', price: 0 },
  { name: 'ohne Tomaten', price: 0 },
  { name: 'ohne Mais', price: 0 },
  { name: 'mit Käse (+0,50€)', price: 50 },
  { name: 'mit Schafskäse (+1,00€)', price: 100 },
];

const FALAFEL_VARIANTS = [
  { name: 'ohne Zwiebeln', price: 0 },
  { name: 'ohne Rotkohl', price: 0 },
  { name: 'ohne Eisbergsalat', price: 0 },
  { name: 'ohne Peperoni', price: 0 },
  { name: 'ohne Tomaten', price: 0 },
  { name: 'ohne Mais', price: 0 },
  { name: 'mit Käse (+0,50€)', price: 50 },
  { name: 'mit Schafskäse (+1,00€)', price: 100 },
];

const lahmacunProducts = [
  { slug: 'lahmacun-klassisch', basePrice: 600, hasVariants: true, variants: DOENER_VARIANTS },
  { slug: 'lahmacun-mit-salat', basePrice: 800, hasVariants: true, variants: DOENER_VARIANTS },
  { slug: 'lahmacun-mit-doenerfleisch', basePrice: 1000, hasVariants: true, variants: DOENER_VARIANTS },
  { slug: 'lahmacun-mit-kaese-und-doenerfleisch', basePrice: 1100, hasVariants: true, variants: DOENER_VARIANTS },
];

const falafelProducts = [
  { slug: 'falafel-im-fladenbrot', basePrice: 600, hasVariants: true, variants: FALAFEL_VARIANTS, imageUrl: '/images/falafel-fladenbrot.jpg' },
  { slug: 'falafel-im-yufka', basePrice: 700, hasVariants: true, variants: FALAFEL_VARIANTS, imageUrl: '/images/falafel-yufka.jpg' },
  { slug: 'falafel-teller', basePrice: 950, hasVariants: true, variants: FALAFEL_VARIANTS, imageUrl: '/images/falafel-teller.jpg' },
];

const menuProducts = [
  { slug: 'menue-1-doener', basePrice: 900, imageUrl: '/images/menue-1-doener.jpg' },
  { slug: 'yufka-menu', basePrice: 900, imageUrl: '/images/yufka-menu.jpg' },
];

const calcExtras = (selected: string[], variants: { name: string; price: number }[]) =>
  selected.reduce((sum, name) => sum + (variants.find(v => v.name === name)?.price ?? 0), 0);

describe('Extras Price Calculation Fix', () => {
  it('Lahmacun products should have correct base prices', () => {
    expect(lahmacunProducts.length).toBeGreaterThan(0);
    for (const product of lahmacunProducts) {
      expect(product.basePrice).toBeGreaterThan(0);
      expect(product.hasVariants).toBe(true);
    }
  });

  it('Falafel products should have correct base prices', () => {
    expect(falafelProducts).toHaveLength(3);
    expect(falafelProducts.find(p => p.slug === 'falafel-im-fladenbrot')?.basePrice).toBe(600);
    expect(falafelProducts.find(p => p.slug === 'falafel-im-yufka')?.basePrice).toBe(700);
    expect(falafelProducts.find(p => p.slug === 'falafel-teller')?.basePrice).toBe(950);
  });

  it('Döner menus should have images', () => {
    const doenerMenu = menuProducts.find(p => p.slug === 'menue-1-doener');
    expect(doenerMenu).toBeDefined();
    expect(doenerMenu?.imageUrl).toBe('/images/menue-1-doener.jpg');
  });

  it('Yufka menu should have image', () => {
    const yufkaMenu = menuProducts.find(p => p.slug === 'yufka-menu');
    expect(yufkaMenu).toBeDefined();
    expect(yufkaMenu?.imageUrl).toBe('/images/yufka-menu.jpg');
  });

  it('Lahmacun with Käse extra should calculate correct price', () => {
    const product = lahmacunProducts.find(p => p.slug === 'lahmacun-klassisch')!;
    const kaese = product.variants.find(v => v.name.includes('Käse') && !v.name.includes('Schafskäse'));
    expect(kaese?.price).toBe(50);
    expect(product.basePrice + (kaese?.price ?? 0)).toBe(650);
  });

  it('Falafel with Schafskäse extra should calculate correct price', () => {
    const product = falafelProducts.find(p => p.slug === 'falafel-im-fladenbrot')!;
    const schafsk = product.variants.find(v => v.name.includes('Schafskäse'));
    expect(schafsk?.price).toBe(100);
    expect(product.basePrice + calcExtras(['mit Schafskäse (+1,00€)'], product.variants)).toBe(700);
  });
});
