import type { Express } from 'express';
import { createClient } from '@supabase/supabase-js';
import { registerAdminQrRoutes } from './qr.route';
import { registerAdminCategoryRoutes } from './categories.route';
import { registerAdminProductRoutes } from './products.route';

export { requireAdmin, requireAdminFromEnv } from './auth';
export { registerAdminQrRoutes } from './qr.route';
export { registerAdminCategoryRoutes } from './categories.route';
export { registerAdminProductRoutes } from './products.route';

export interface MountAdminOptions {
  supabaseUrl?: string;
  supabaseServiceRoleKey?: string;
  adminToken?: string;
}

/**
 * Mount all /api/admin/* routes. Returns true if mounted, false if skipped
 * due to missing config (caller should log a warning).
 */
export function mountAdmin(app: Express, opts: MountAdminOptions = {}): boolean {
  const url = opts.supabaseUrl ?? process.env.VITE_SUPABASE_URL;
  const key = opts.supabaseServiceRoleKey ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  const token = opts.adminToken ?? process.env.ADMIN_API_TOKEN;

  if (!url || !key || !token) return false;

  const client = createClient(url, key, { auth: { persistSession: false } });
  registerAdminQrRoutes(app, { client, adminToken: token });
  registerAdminCategoryRoutes(app, { client, adminToken: token });
  registerAdminProductRoutes(app, { client, adminToken: token });
  return true;
}
