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
 *
 * Photo-import routes are behind MENU_IMPORT_ENABLED=true because Gemma 3 12B
 * demonstrably hallucinates entire menus from non-menu images (tested with a
 * utility bill — it returned "Pommes und Cola"). Until we have a reliable
 * vision model (llama3.2-vision, qwen2.5-vl, or funded Anthropic), the
 * upload-photo flow stays disabled. The Menü-Editor UI uses plain CRUD
 * instead.
 */
export function mountMenu(app: Express): boolean {
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const token = process.env.ADMIN_API_TOKEN;
  if (!url || !key || !token) return false;

  const client = createClient(url, key, { auth: { persistSession: false } });

  if (process.env.MENU_IMPORT_ENABLED === 'true') {
    registerMenuImportRoutes(app, { adminToken: token });
    registerMenuCommitRoute(app, { client, adminToken: token });
  } else {
    // Explicit 503 with clear message instead of silent 404 — easier to debug
    // if anyone tries to curl the old endpoint.
    const disabled = (_req: unknown, res: { status: (n: number) => { json: (b: unknown) => void } }) => {
      res.status(503).json({
        error: 'menu photo import disabled — use the CRUD editor at /admin/menu instead',
      });
    };
    app.post('/api/admin/menu/import', disabled as never);
    app.post('/api/admin/menu/import/commit', disabled as never);
  }

  return true;
}
