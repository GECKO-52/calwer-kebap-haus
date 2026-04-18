import type { SupabaseClient } from '@supabase/supabase-js';
import type { QrRecord, QrStore, QrType } from './resolve';

interface Row {
  slug: string;
  tenantId: number | null;
  type: QrType;
  targetPath: string;
  scansTotal: number;
  lastScanAt: string | null;
  active: boolean;
  tableId: number | null;
}

function toRecord(row: Row): QrRecord {
  return {
    slug: row.slug,
    tenantId: row.tenantId,
    type: row.type,
    targetPath: row.targetPath,
    scansTotal: row.scansTotal,
    lastScanAt: row.lastScanAt ? new Date(row.lastScanAt) : null,
    active: row.active,
    ...(row.tableId !== null ? { tableId: row.tableId } : {}),
  };
}

export function createSupabaseQrStore(client: SupabaseClient): QrStore {
  return {
    async findBySlug(slug) {
      const { data, error } = await client
        .from('qr_codes')
        .select('slug,tenantId,type,targetPath,scansTotal,lastScanAt,active,tableId')
        .eq('slug', slug)
        .maybeSingle();

      if (error) throw error;
      if (!data) return null;
      return toRecord(data as Row);
    },

    async recordScan(slug, when) {
      const { error } = await client.rpc('record_qr_scan', {
        slug_arg: slug,
        at_arg: when.toISOString(),
      });
      if (error) throw error;
    },
  };
}
