import type { Express } from 'express';
import { createClient } from '@supabase/supabase-js';
import { registerMenuImportRoutes } from './import.route';
import { registerMenuCommitRoute } from './commit.route';

export { extractMenuFromImage, parseMenuResponse } from './extractor';
export type {
  MenuDraft,
  MenuCategoryDraft,
  MenuItemDraft,
  SupportedMime,
} from './extractor';
export { registerMenuImportRoutes } from './import.route';
export { registerMenuCommitRoute } from './commit.route';

/**
 * Mount all /api/admin/menu/* routes in one call. Skips silently if required
 * env is missing; caller should log. Returns true on success.
 */
export function mountMenu(app: Express): boolean {
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const token = process.env.ADMIN_API_TOKEN;
  if (!url || !key || !token) return false;

  const client = createClient(url, key, { auth: { persistSession: false } });
  registerMenuImportRoutes(app, { adminToken: token });
  registerMenuCommitRoute(app, { client, adminToken: token });
  return true;
}
