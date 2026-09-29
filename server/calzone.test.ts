import { describe, it, expect } from 'vitest';

const CALZONE_VARIANTS = [
  { name: 'mit Knoblauch', price: 0 },
  { name: 'mit Peperoni', price: 100 },
  { name: 'mit Oliven', price: 100 },
  { name: 'mit Thunfisch', price: 100 },
  { name: 'mit Champignons', price: 100 },
  { name: 'mit Zwiebeln', price: 100 },
  { name: 'mit Paprika', price: 100 },
  { name: 'mit Artischocken', price: 100 },
  { name: 'mit Salami', price: 100 },
  { name: 'mit Schinken', price: 100 },
  { name: 'mit Hackfleisch', price: 100 },
  { name: 'mit Spinat', price: 100 },
  { name: 'mit Lachs', price: 100 },
  { name: 'mit Mozzarella', price: 100 },
  { name: 'mit Schafskäse', price: 100 },
  { name: 'mit Käse, extra', price: 50 },
  { name: 'mit Mais', price: 100 },
  { name: 'mit Brokkoli', price: 100 },
  { name: 'mit Jalapenos', price: 100 },
  { name: 'mit Ananas', price: 100 },
];

const calzoneProducts = [
  { slug: 'calzone-calwer', basePrice: 1150, imageUrl: '/images/calzone-calwer.jpg', description: 'Mit Truthahnsalami und Käse', hasVariants: true, variants: CALZONE_VARIANTS },
  { slug: 'calzone-super', basePrice: 1150, imageUrl: '/images/calzone-super.jpg', description: 'Mit Champignons und Salami', hasVariants: true, variants: CALZONE_VARIANTS },
  { slug: 'vegetarische-calzone', basePrice: 1050, imageUrl: '/images/vegetarische-calzone.jpg', description: 'Mit Artischocken und Gemüse', hasVariants: true, variants: CALZONE_VARIANTS },
  { slug: 'calzone-italia-mozzarella', basePrice: 1000, imageUrl: '/images/calzone-italia-mozzarella.jpg', description: 'Mit Mozzarella und Tomaten', hasVariants: true, variants: CALZONE_VARIANTS },
];

const calcExtras = (selected: string[], variants: { name: string; price: number }[]) =>
  selected.reduce((sum, name) => sum + (variants.find(v => v.name === name)?.price ?? 0), 0);

describe('Calzone Products', () => {
  it('should have correct base prices for all calzones', () => {
    expect(calzoneProducts.find(p => p.slug === 'calzone-calwer')?.basePrice).toBe(1150);
    expect(calzoneProducts.find(p => p.slug === 'calzone-super')?.basePrice).toBe(1150);
    expect(calzoneProducts.find(p => p.slug === 'vegetarische-calzone')?.basePrice).toBe(1050);
    expect(calzoneProducts.find(p => p.slug === 'calzone-italia-mozzarella')?.basePrice).toBe(1000);
  });

  it('should have 20 pizza extras for all calzones', () => {
    for (const calzone of calzoneProducts) {
      expect(calzone.variants).toHaveLength(20);
    }
  });

  it('should have correct image paths', () => {
    expect(calzoneProducts.find(p => p.slug === 'calzone-calwer')?.imageUrl).toBe('/images/calzone-calwer.jpg');
    expect(calzoneProducts.find(p => p.slug === 'calzone-super')?.imageUrl).toBe('/images/calzone-super.jpg');
    expect(calzoneProducts.find(p => p.slug === 'vegetarische-calzone')?.imageUrl).toBe('/images/vegetarische-calzone.jpg');
    expect(calzoneProducts.find(p => p.slug === 'calzone-italia-mozzarella')?.imageUrl).toBe('/images/calzone-italia-mozzarella.jpg');
  });

  it('should include olives extra with 1€ price', () => {
    for (const calzone of calzoneProducts) {
      const olivesExtra = calzone.variants.find(v => v.name === 'mit Oliven');
      expect(olivesExtra).toBeDefined();
      expect(olivesExtra!.price).toBe(100);
    }
  });

  it('should include free garlic extra', () => {
    for (const calzone of calzoneProducts) {
      const garlicExtra = calzone.variants.find(v => v.name === 'mit Knoblauch');
      expect(garlicExtra).toBeDefined();
      expect(garlicExtra!.price).toBe(0);
    }
  });

  it('should calculate correct price with extras (Calzone Calwer + Oliven + Thunfisch)', () => {
    const calwerCalzone = calzoneProducts.find(p => p.slug === 'calzone-calwer')!;
    const total = calwerCalzone.basePrice + calcExtras(['mit Oliven', 'mit Thunfisch'], calwerCalzone.variants);
    expect(total).toBe(1350);
  });

  it('should have correct descriptions', () => {
    expect(calzoneProducts.find(p => p.slug === 'calzone-calwer')?.description).toContain('Truthahnsalami');
    expect(calzoneProducts.find(p => p.slug === 'calzone-super')?.description).toContain('Champignons');
    expect(calzoneProducts.find(p => p.slug === 'vegetarische-calzone')?.description).toContain('Artischocken');
    expect(calzoneProducts.find(p => p.slug === 'calzone-italia-mozzarella')?.description).toContain('Mozzarella');
  });
});
