import { describe, it, expect, vi } from 'vitest';
import { resolveQrSlug, type QrStore, type QrRecord } from './resolve';

function makeStore(initial: Record<string, QrRecord>): QrStore {
  const db = new Map(Object.entries(initial));
  return {
    findBySlug: vi.fn(async (slug: string) => db.get(slug) ?? null),
    recordScan: vi.fn(async (slug, when) => {
      const rec = db.get(slug);
      if (!rec) return;
      rec.scansTotal += 1;
      rec.lastScanAt = when;
    }),
  };
}

const baseRecord: QrRecord = {
  slug: 'k7m4x9qb',
  tenantId: 'calwer',
  type: 'flyer',
  targetPath: '/',
  scansTotal: 0,
  lastScanAt: null,
  active: true,
};

describe('resolveQrSlug', () => {
  it('returns target path and type for known active slug', async () => {
    const store = makeStore({ k7m4x9qb: { ...baseRecord } });
    const now = new Date('2026-04-18T20:00:00Z');

    const result = await resolveQrSlug('k7m4x9qb', store, now);

    expect(result).toEqual({
      found: true,
      tenantId: 'calwer',
      type: 'flyer',
      targetPath: '/',
    });
  });

  it('increments scansTotal and stamps lastScanAt on resolution', async () => {
    const store = makeStore({ k7m4x9qb: { ...baseRecord } });
    const now = new Date('2026-04-18T20:00:00Z');

    await resolveQrSlug('k7m4x9qb', store, now);

    expect(store.recordScan).toHaveBeenCalledWith('k7m4x9qb', now);
  });

  it('returns found:false for unknown slug without recording scan', async () => {
    const store = makeStore({});
    const result = await resolveQrSlug('missing1', store, new Date());

    expect(result.found).toBe(false);
    expect(store.recordScan).not.toHaveBeenCalled();
  });

  it('refuses to resolve inactive slugs (soft-deleted / rotated out)', async () => {
    const store = makeStore({
      k7m4x9qb: { ...baseRecord, active: false },
    });

    const result = await resolveQrSlug('k7m4x9qb', store, new Date());

    expect(result.found).toBe(false);
    expect(store.recordScan).not.toHaveBeenCalled();
  });

  it('propagates table context when type is table', async () => {
    const store = makeStore({
      t3abc: {
        ...baseRecord,
        slug: 't3abc',
        type: 'table',
        tableId: 3,
        targetPath: '/?t=3',
      },
    });

    const result = await resolveQrSlug('t3abc', store, new Date());

    expect(result).toMatchObject({
      found: true,
      type: 'table',
      tableId: 3,
    });
  });
});
