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
