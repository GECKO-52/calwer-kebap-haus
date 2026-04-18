export type QrType = 'table' | 'flyer' | 'poster' | 'karton' | 'social' | 'custom';

export interface QrRecord {
  slug: string;
  tenantId: number | null;
  type: QrType;
  targetPath: string;
  scansTotal: number;
  lastScanAt: Date | null;
  active: boolean;
  tableId?: number;
}

export interface QrStore {
  findBySlug(slug: string): Promise<QrRecord | null>;
  recordScan(slug: string, when: Date): Promise<void>;
}

export type ResolveResult =
  | {
      found: true;
      tenantId: number | null;
      type: QrType;
      targetPath: string;
      tableId?: number;
    }
  | { found: false };

export async function resolveQrSlug(
  slug: string,
  store: QrStore,
  now: Date
): Promise<ResolveResult> {
  const record = await store.findBySlug(slug);
  if (!record || !record.active) return { found: false };

  await store.recordScan(slug, now);

  return {
    found: true,
    tenantId: record.tenantId,
    type: record.type,
    targetPath: record.targetPath,
    ...(record.tableId !== undefined ? { tableId: record.tableId } : {}),
  };
}
