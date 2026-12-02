import { createClient } from '@supabase/supabase-js';
import { createSupabaseQrStore } from './supabaseStore';
import { createLocalQrStore, withLocalQrFallback } from './localStore';
import type { QrStore } from './resolve';

/**
 * Build a live QrStore from environment. Uses the anon key on purpose:
 * resolveQrSlug needs only SELECT on active rows (allowed by RLS) and
 * record_qr_scan RPC (granted to anon). service_role stays out of the
 * public request path.
 *
 * PA-0 Admin Control Center (2026-11-15): always returns a usable store now —
 * never null, never "QR hub disabled". With Supabase configured, a Supabase
 * outage falls through to the same local JSON file the admin QR routes already
 * use (withLocalQrFallback); without Supabase configured at all, the local store
 * alone still serves real, already-printed QR codes instead of disabling the
 * entire /q/:slug feature.
 */
export function createQrStoreFromEnv(): QrStore {
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) return createLocalQrStore();
  const client = createClient(url, key, { auth: { persistSession: false } });
  return withLocalQrFallback(createSupabaseQrStore(client));
}
