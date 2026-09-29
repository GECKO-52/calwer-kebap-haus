import { describe, it, expect } from 'vitest';

const LAHMACUN_VARIANTS = [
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
  { id: 200, name: 'Lahmacun klassisch', slug: 'lahmacun-klassisch', basePrice: 600, hasVariants: true, variants: LAHMACUN_VARIANTS, imageUrl: '/images/lahmacun-klassisch.jpg' },
  { id: 201, name: 'Lahmacun mit Salat', slug: 'lahmacun-mit-salat', basePrice: 800, hasVariants: true, variants: LAHMACUN_VARIANTS, imageUrl: '/images/lahmacun-salat.jpg' },
  { id: 202, name: 'Lahmacun mit Dönerfleisch', slug: 'lahmacun-mit-doenerfleisch', basePrice: 1000, hasVariants: true, variants: LAHMACUN_VARIANTS, imageUrl: '/images/lahmacun-doenerfleisch.jpg' },
  { id: 203, name: 'Lahmacun mit Käse und Dönerfleisch', slug: 'lahmacun-mit-kaese-und-doenerfleisch', basePrice: 1100, hasVariants: true, variants: LAHMACUN_VARIANTS, imageUrl: '/images/lahmacun-kaese-doenerfleisch.jpg' },
];

const calcExtrasPrice = (selected: string[], variants: typeof LAHMACUN_VARIANTS) =>
  selected.reduce((sum, name) => sum + (variants.find(v => v.name === name)?.price ?? 0), 0);

describe('Lahmacun Products', () => {
  it('should have 4 Lahmacun products with correct prices', () => {
    expect(lahmacunProducts).toHaveLength(4);
    expect(lahmacunProducts.find(p => p.slug === 'lahmacun-klassisch')?.basePrice).toBe(600);
    expect(lahmacunProducts.find(p => p.slug === 'lahmacun-mit-salat')?.basePrice).toBe(800);
    expect(lahmacunProducts.find(p => p.slug === 'lahmacun-mit-doenerfleisch')?.basePrice).toBe(1000);
    expect(lahmacunProducts.find(p => p.slug === 'lahmacun-mit-kaese-und-doenerfleisch')?.basePrice).toBe(1100);
  });

  it('should have döner-style extras (6 free + 2 paid)', () => {
    for (const product of lahmacunProducts) {
      expect(product.hasVariants).toBe(true);
      expect(product.variants).toHaveLength(8);
      const freeExtras = product.variants.filter(v => v.price === 0);
      expect(freeExtras).toHaveLength(6);
      expect(freeExtras.map(e => e.name)).toContain('ohne Zwiebeln');
      expect(freeExtras.map(e => e.name)).toContain('ohne Rotkohl');
      const paidExtras = product.variants.filter(v => v.price > 0);
      expect(paidExtras).toHaveLength(2);
      expect(paidExtras.find(e => e.name.includes('Käse'))?.price).toBe(50);
      expect(paidExtras.find(e => e.name.includes('Schafskäse'))?.price).toBe(100);
    }
  });

  it('should calculate correct price with Käse extra', () => {
    const product = lahmacunProducts.find(p => p.slug === 'lahmacun-klassisch')!;
    expect(product.basePrice + calcExtrasPrice(['mit Käse (+0,50€)'], product.variants)).toBe(650);
  });

  it('should calculate correct price with Schafskäse extra', () => {
    const product = lahmacunProducts.find(p => p.slug === 'lahmacun-mit-salat')!;
    expect(product.basePrice + calcExtrasPrice(['mit Schafskäse (+1,00€)'], product.variants)).toBe(900);
  });

  it('should calculate correct price with both cheese extras', () => {
    const product = lahmacunProducts.find(p => p.slug === 'lahmacun-mit-doenerfleisch')!;
    expect(product.basePrice + calcExtrasPrice(['mit Käse (+0,50€)', 'mit Schafskäse (+1,00€)'], product.variants)).toBe(1150);
  });

  it('should have correct image URLs', () => {
    for (const product of lahmacunProducts) {
      expect(product.imageUrl).toMatch(/^\/images\/lahmacun-.*\.jpg$/);
    }
  });

  it('should have no price increase for free extras', () => {
    const product = lahmacunProducts.find(p => p.slug === 'lahmacun-klassisch')!;
    expect(product.basePrice + calcExtrasPrice(['ohne Zwiebeln'], product.variants)).toBe(600);
  });

  it('should have correct base price without any extras', () => {
    const product = lahmacunProducts.find(p => p.slug === 'lahmacun-mit-kaese-und-doenerfleisch')!;
    expect(product.basePrice).toBe(1100);
  });
});
