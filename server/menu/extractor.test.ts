import { describe, it, expect } from 'vitest';
import { parseMenuResponse, type MenuDraft } from './extractor';

describe('parseMenuResponse (pure function)', () => {
  it('parses a well-formed response into MenuDraft', () => {
    const raw = JSON.stringify({
      categories: [
        {
          name: 'Döner',
          items: [
            { name: 'Döner Klassisch', description: 'Kalbfleisch, Salat', priceCents: 800 },
            { name: 'Dürüm', priceCents: 850 },
          ],
        },
      ],
    });
    const draft = parseMenuResponse(raw);
    expect(draft.categories).toHaveLength(1);
    expect(draft.categories[0].name).toBe('Döner');
    expect(draft.categories[0].items).toHaveLength(2);
    expect(draft.categories[0].items[0].priceCents).toBe(800);
    expect(draft.categories[0].items[1].description).toBeUndefined();
  });

  it('strips leading/trailing markdown code fences', () => {
    const raw = '```json\n{"categories":[{"name":"X","items":[{"name":"Y","priceCents":100}]}]}\n```';
    const draft = parseMenuResponse(raw);
    expect(draft.categories[0].name).toBe('X');
  });

  it('throws on invalid JSON', () => {
    expect(() => parseMenuResponse('not json at all')).toThrow(/parse/i);
  });

  it('throws when shape does not match schema (missing items array)', () => {
    const raw = JSON.stringify({ categories: [{ name: 'X' }] });
    expect(() => parseMenuResponse(raw)).toThrow();
  });

  it('throws when priceCents is negative or non-integer', () => {
    const bad = JSON.stringify({
      categories: [{ name: 'X', items: [{ name: 'Y', priceCents: -1 }] }],
    });
    expect(() => parseMenuResponse(bad)).toThrow();

    const bad2 = JSON.stringify({
      categories: [{ name: 'X', items: [{ name: 'Y', priceCents: 9.99 }] }],
    });
    expect(() => parseMenuResponse(bad2)).toThrow();
  });

  it('normalises excessive whitespace in names', () => {
    const raw = JSON.stringify({
      categories: [
        { name: '  Pizza   ', items: [{ name: '  Margherita  ', priceCents: 700 }] },
      ],
    });
    const draft = parseMenuResponse(raw);
    expect(draft.categories[0].name).toBe('Pizza');
    expect(draft.categories[0].items[0].name).toBe('Margherita');
  });

  it('rejects empty categories or items arrays (likely OCR failure)', () => {
    expect(() => parseMenuResponse(JSON.stringify({ categories: [] }))).toThrow();
    expect(() =>
      parseMenuResponse(JSON.stringify({ categories: [{ name: 'X', items: [] }] }))
    ).toThrow();
  });

  it('accepts optional variants array on items (sizes/Portions)', () => {
    const raw = JSON.stringify({
      categories: [
        {
          name: 'Pizza',
          items: [
            {
              name: 'Margherita',
              priceCents: 700,
              variants: [
                { label: '26cm', priceCents: 700 },
                { label: '30cm', priceCents: 900 },
              ],
            },
          ],
        },
      ],
    });
    const draft: MenuDraft = parseMenuResponse(raw);
    expect(draft.categories[0].items[0].variants).toHaveLength(2);
    expect(draft.categories[0].items[0].variants![1].priceCents).toBe(900);
  });
});
