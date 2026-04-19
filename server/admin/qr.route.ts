import type { Express } from 'express';
import type { SupabaseClient } from '@supabase/supabase-js';
import { generateQrToken } from '../qr/token';
import { requireAdmin } from './auth';
import type { QrType } from '../qr/resolve';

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

export function registerAdminQrRoutes(app: Express, deps: AdminQrDeps): void {
  const gate = requireAdmin({ token: deps.adminToken });

  app.get('/api/admin/qr', gate, async (req, res) => {
    const typeParam = typeof req.query.type === 'string' ? req.query.type : null;
    if (typeParam && !VALID_TYPES.includes(typeParam as QrType)) {
      res.status(400).json({ error: 'type filter invalid' });
      return;
    }

    let query = deps.client
      .from('qr_codes')
      .select('*')
      .order('createdAt', { ascending: false })
      .limit(500);

    if (typeParam) query = query.eq('type', typeParam);

    const { data, error } = await query;
    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }
    res.json(data ?? []);
  });

  app.patch('/api/admin/qr/:slug/rotate', gate, async (req, res) => {
    const slug = req.params.slug;

    const { data: existing, error: readErr } = await deps.client
      .from('qr_codes')
      .select('*')
      .eq('slug', slug)
      .maybeSingle();
    if (readErr) {
      res.status(500).json({ error: readErr.message });
      return;
    }
    if (!existing) {
      res.status(404).json({ error: 'not found' });
      return;
    }

    for (let attempt = 0; attempt < 2; attempt++) {
      const newSlug = generateQrToken();
      const { data, error } = await deps.client
        .from('qr_codes')
        .update({ slug: newSlug })
        .eq('slug', slug)
        .select('*')
        .single();

      if (!error && data) {
        res.json(data);
        return;
      }
      if (error && !String(error.code).startsWith('23')) {
        res.status(500).json({ error: error.message });
        return;
      }
    }
    res.status(500).json({ error: 'slug collision after retry' });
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

    const { data, error } = await deps.client
      .from('qr_codes')
      .update(update)
      .eq('slug', slug)
      .select('*')
      .maybeSingle();

    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }
    if (!data) {
      res.status(404).json({ error: 'not found' });
      return;
    }
    res.json(data);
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

    // Retry once on the astronomically-unlikely slug collision.
    for (let attempt = 0; attempt < 2; attempt++) {
      const slug = generateQrToken();
      const insert = {
        slug,
        type: body.type,
        targetPath,
        label: body.label ?? null,
        tableId: body.tableId ?? null,
        tenantId: body.tenantId ?? null,
      };
      const { data, error } = await deps.client
        .from('qr_codes')
        .insert(insert)
        .select('*')
        .single();

      if (!error) {
        res.status(201).json(data);
        return;
      }

      if (!String(error.code).startsWith('23')) {
        // not a uniqueness violation — bail out with details
        res.status(500).json({ error: error.message });
        return;
      }
      // else: try again with a fresh slug
    }

    res.status(500).json({ error: 'slug collision after retry' });
  });
}
