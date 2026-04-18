import { createClient } from '@supabase/supabase-js';
import { createSupabaseQrStore } from './supabaseStore';
import type { QrStore } from './resolve';

/**
 * Build a live QrStore from environment. Uses the anon key on purpose:
 * resolveQrSlug needs only SELECT on active rows (allowed by RLS) and
 * record_qr_scan RPC (granted to anon). service_role stays out of the
 * public request path.
 */
export function createQrStoreFromEnv(): QrStore | null {
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  const client = createClient(url, key, { auth: { persistSession: false } });
  return createSupabaseQrStore(client);
}
