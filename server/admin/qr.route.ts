import type { Express } from 'express';
import type { SupabaseClient } from '@supabase/supabase-js';
import QRCode from 'qrcode';
import { generateQrToken } from '../qr/token';
import { requireAdmin } from './auth';
import type { QrType } from '../qr/resolve';
import {
  localQrGetAll, localQrGetBySlug, localQrCreate,
  localQrUpdate, localQrRotate,
} from '../qr-local';

const VALID_TYPES: readonly QrType[] = [
  'table',
  'flyer',
  'poster',
  'karton',
  'social',
  'custom',
];

const MAX_TARGET_PATH = 512;
const MAX_LABEL = 120;

export interface AdminQrDeps {
  client: SupabaseClient;
  adminToken: string;
}

interface CreateBody {
  type?: string;
  targetPath?: string;
  label?: string;
  tableId?: number;
  tenantId?: number;
}

function scanUrl(req: { protocol: string; get(name: string): string | undefined }, slug: string): string {
  const envBase = process.env.PUBLIC_BASE_URL?.replace(/\/$/, '');
  if (envBase) return `${envBase}/q/${slug}`;
  const host = req.get('host') ?? 'localhost';
  return `${req.protocol}://${host}/q/${slug}`;
}

export function registerAdminQrRoutes(app: Express, deps: AdminQrDeps): void {
  const gate = requireAdmin({ token: deps.adminToken });

  app.get('/api/admin/qr/:slug/image.:ext', gate, async (req, res) => {
    const { slug, ext } = req.params as { slug: string; ext: string };
    if (ext !== 'svg' && ext !== 'png') {
      res.status(400).json({ error: 'unsupported format — use svg or png' });
      return;
    }

    const { data: row, error } = await deps.client
      .from('qr_codes')
      .select('slug')
      .eq('slug', slug)
      .maybeSingle();
    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }
    if (!row) {
      res.status(404).json({ error: 'not found' });
      return;
    }

    const url = scanUrl(req, slug);
    const size = Math.min(2048, Math.max(128, Number(req.query.size ?? 512) || 512));
    const margin = Math.max(0, Math.min(8, Number(req.query.margin ?? 2) || 2));
    // ECC level M is the sweet spot for print: ~15% damage tolerance without
    // blowing up the module count. Scans through smudges + pizza grease still work.
    const opts = { errorCorrectionLevel: 'M' as const, margin, width: size };

    try {
      if (ext === 'svg') {
        const svg = await QRCode.toString(url, { ...opts, type: 'svg' });
        res.type('image/svg+xml');
        res.setHeader('Cache-Control', 'private, max-age=300');
        res.send(svg);
      } else {
        const png = await QRCode.toBuffer(url, { ...opts, type: 'png' });
        res.type('image/png');
        res.setHeader('Cache-Control', 'private, max-age=300');
        res.send(png);
      }
    } catch (e) {
      res.status(500).json({ error: (e as Error).message });
    }
  });

  app.get('/api/admin/qr', gate, async (req, res) => {
    const typeParam = typeof req.query.type === 'string' ? req.query.type : null;
    if (typeParam && !VALID_TYPES.includes(typeParam as QrType)) {
      res.status(400).json({ error: 'type filter invalid' });
      return;
    }

    try {
      let query = deps.client
        .from('qr_codes')
        .select('*')
        .order('createdAt', { ascending: false })
        .limit(500);
      if (typeParam) query = query.eq('type', typeParam);
      const { data, error } = await query;
      if (!error) { res.json(data ?? []); return; }
    } catch (_e) {}
    // Fallback: lokale JSON-Datei
    res.json(localQrGetAll(typeParam ?? undefined));
  });

  app.patch('/api/admin/qr/:slug/rotate', gate, async (req, res) => {
    const slug = req.params.slug;

    try {
      const { data: existing, error: readErr } = await deps.client
        .from('qr_codes').select('*').eq('slug', slug).maybeSingle();
      if (!readErr && existing) {
        for (let attempt = 0; attempt < 2; attempt++) {
          const newSlug = generateQrToken();
          const { data, error } = await deps.client
            .from('qr_codes').update({ slug: newSlug }).eq('slug', slug).select('*').single();
          if (!error && data) { res.json(data); return; }
          if (error && !String(error.code).startsWith('23')) break;
        }
      }
    } catch (_e) {}
    // Fallback: lokale JSON-Datei
    const rotated = localQrRotate(slug);
    if (!rotated) { res.status(404).json({ error: 'not found' }); return; }
    res.json(rotated);
  });

  app.patch('/api/admin/qr/:slug', gate, async (req, res) => {
    const slug = req.params.slug;
    const body = (req.body ?? {}) as { active?: boolean; label?: string; targetPath?: string };

    const update: Record<string, unknown> = {};
    if (typeof body.active === 'boolean') update.active = body.active;
    if (typeof body.label === 'string') {
      if (body.label.length > MAX_LABEL) {
        res.status(400).json({ error: `label must be ≤ ${MAX_LABEL} chars` });
        return;
      }
      update.label = body.label;
    }
    if (typeof body.targetPath === 'string') {
      if (body.targetPath.length > MAX_TARGET_PATH) {
        res.status(400).json({ error: `targetPath must be ≤ ${MAX_TARGET_PATH} chars` });
        return;
      }
      update.targetPath = body.targetPath;
    }

    if (Object.keys(update).length === 0) {
      res.status(400).json({ error: 'no updatable fields provided' });
      return;
    }

    try {
      const { data, error } = await deps.client
        .from('qr_codes').update(update).eq('slug', slug).select('*').maybeSingle();
      if (!error) {
        if (!data) { res.status(404).json({ error: 'not found' }); return; }
        res.json(data); return;
      }
    } catch (_e) {}
    // Fallback: lokale JSON-Datei
    const updated = localQrUpdate(slug, update as Parameters<typeof localQrUpdate>[1]);
    if (!updated) { res.status(404).json({ error: 'not found' }); return; }
    res.json(updated);
  });

  app.post('/api/admin/qr', gate, async (req, res) => {
    const body = (req.body ?? {}) as CreateBody;

    if (!body.type || !VALID_TYPES.includes(body.type as QrType)) {
      res.status(400).json({ error: 'type must be one of: ' + VALID_TYPES.join(', ') });
      return;
    }

    const targetPath = body.targetPath ?? '/';
    if (typeof targetPath !== 'string' || targetPath.length > MAX_TARGET_PATH) {
      res.status(400).json({ error: `targetPath must be ≤ ${MAX_TARGET_PATH} chars` });
      return;
    }

    if (body.label !== undefined) {
      if (typeof body.label !== 'string' || body.label.length > MAX_LABEL) {
        res.status(400).json({ error: `label must be ≤ ${MAX_LABEL} chars` });
        return;
      }
    }

    // Supabase versuchen
    try {
      for (let attempt = 0; attempt < 2; attempt++) {
        const slug = generateQrToken();
        const insert = {
          slug, type: body.type, targetPath,
          label: body.label ?? null,
          tableId: body.tableId ?? null,
          tenantId: body.tenantId ?? null,
        };
        const { data, error } = await deps.client
          .from('qr_codes').insert(insert).select('*').single();
        if (!error) { res.status(201).json(data); return; }
        if (!String(error.code).startsWith('23')) break;
      }
    } catch (_e) {}
    // Fallback: lokale JSON-Datei
    const localQr = localQrCreate({
      type: body.type, targetPath,
      label: body.label ?? null,
      tableId: body.tableId ?? null,
      tenantId: body.tenantId ?? null,
    });
    res.status(201).json(localQr);
  });
}
