// PA-0 Admin Control Center (2026-11-15): der öffentliche /q/:slug-Redirect (das,
// worauf echte gedruckte Flyer/Pizzakartons zeigen) war ausschließlich Supabase-
// gebunden — ohne den lokalen JSON-Fallback, den die Admin-QR-Routen
// (server/admin/qr.route.ts) für genau diesen Fall längst haben. Ist Supabase nicht
// erreichbar, bekam ein Kunde beim echten Scannen "500 Internal error", während das
// Admin-Dashboard dank seines Fallbacks weiterhin "65 QR-Codes" fröhlich anzeigte —
// zwei widersprüchliche Wahrheiten. Dieser Store wendet exakt dasselbe, bereits
// akzeptierte Fallback-Muster auf den Resolve-Pfad an. Keine neue Architektur.
import type { QrRecord, QrStore, QrType } from './resolve';
import { localQrGetBySlug, localQrIncrementScan, type LocalQrCode } from '../qr-local';

function toRecord(row: LocalQrCode): QrRecord {
  return {
    slug: row.slug,
    tenantId: row.tenantId,
    type: row.type as QrType,
    targetPath: row.targetPath,
    scansTotal: row.scansTotal,
    // Die lokale Datei trackt lastScanAt (noch) nicht pro Scan — Admin zeigt für
    // lokal-aufgelöste Codes entsprechend keinen Zeitpunkt, statt einen zu erfinden.
    lastScanAt: null,
    active: row.active,
    ...(row.tableId !== null ? { tableId: row.tableId } : {}),
  };
}

export function createLocalQrStore(): QrStore {
  return {
    async findBySlug(slug) {
      const row = localQrGetBySlug(slug);
      return row ? toRecord(row) : null;
    },
    async recordScan(slug) {
      localQrIncrementScan(slug);
    },
  };
}

/**
 * Wraps a primary (Supabase) QrStore with the local JSON fallback. Any primary
 * failure (network/outage/misconfiguration) falls through to the local store
 * instead of surfacing a 500 to a customer scanning a real, already-printed code.
 */
export function withLocalQrFallback(primary: QrStore): QrStore {
  const local = createLocalQrStore();
  return {
    async findBySlug(slug) {
      try {
        return await primary.findBySlug(slug);
      } catch {
        return local.findBySlug(slug);
      }
    },
    async recordScan(slug, when) {
      try {
        await primary.recordScan(slug, when);
      } catch {
        await local.recordScan(slug, when);
      }
    },
  };
}
