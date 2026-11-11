// Lokaler JSON-Fallback für QR-Codes wenn Supabase nicht verfügbar ist.
import path from 'path';
import fs from 'fs';
import { generateQrToken } from './qr/token';
import { resolveDataDir } from './_core/data-dir';

const DATA_DIR = resolveDataDir();
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const QR_FILE = path.join(DATA_DIR, 'qr_codes.json');

export type LocalQrCode = {
  id: number;
  slug: string;
  type: string;
  targetPath: string;
  label: string | null;
  tableId: number | null;
  tenantId: number | null;
  active: boolean;
  scansTotal: number;
  createdAt: string;
  updatedAt: string;
};

function readQrs(): LocalQrCode[] {
  try {
    if (!fs.existsSync(QR_FILE)) return [];
    return JSON.parse(fs.readFileSync(QR_FILE, 'utf8'));
  } catch {
    return [];
  }
}

function writeQrs(qrs: LocalQrCode[]): void {
  fs.writeFileSync(QR_FILE, JSON.stringify(qrs, null, 2));
}

export function localQrGetAll(typeFilter?: string): LocalQrCode[] {
  const all = readQrs();
  if (typeFilter) return all.filter(q => q.type === typeFilter);
  return all.sort((a, b) => b.id - a.id);
}

export function localQrGetBySlug(slug: string): LocalQrCode | null {
  return readQrs().find(q => q.slug === slug) ?? null;
}

export function localQrCreate(input: {
  type: string;
  targetPath: string;
  label?: string | null;
  tableId?: number | null;
  tenantId?: number | null;
}): LocalQrCode {
  const qrs = readQrs();
  const now = new Date().toISOString();
  const id = (qrs.reduce((max, q) => Math.max(max, q.id), 0)) + 1;
  const slug = generateQrToken();

  const newQr: LocalQrCode = {
    id,
    slug,
    type: input.type,
    targetPath: input.targetPath ?? '/',
    label: input.label ?? null,
    tableId: input.tableId ?? null,
    tenantId: input.tenantId ?? null,
    active: true,
    scansTotal: 0,
    createdAt: now,
    updatedAt: now,
  };

  writeQrs([...qrs, newQr]);
  return newQr;
}

export function localQrUpdate(slug: string, update: Partial<Pick<LocalQrCode, 'active' | 'label' | 'targetPath'>>): LocalQrCode | null {
  const qrs = readQrs();
  const idx = qrs.findIndex(q => q.slug === slug);
  if (idx === -1) return null;
  qrs[idx] = { ...qrs[idx], ...update, updatedAt: new Date().toISOString() };
  writeQrs(qrs);
  return qrs[idx];
}

export function localQrRotate(slug: string): LocalQrCode | null {
  const qrs = readQrs();
  const idx = qrs.findIndex(q => q.slug === slug);
  if (idx === -1) return null;
  qrs[idx].slug = generateQrToken();
  qrs[idx].updatedAt = new Date().toISOString();
  writeQrs(qrs);
  return qrs[idx];
}

export function localQrIncrementScan(slug: string): void {
  const qrs = readQrs();
  const idx = qrs.findIndex(q => q.slug === slug);
  if (idx === -1) return;
  qrs[idx].scansTotal += 1;
  writeQrs(qrs);
}
