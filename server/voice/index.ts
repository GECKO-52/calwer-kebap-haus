import type { Express } from 'express';
import { createClient } from '@supabase/supabase-js';
import { registerVoiceAgentRoutes } from './agents.route';

export { registerVoiceAgentRoutes } from './agents.route';

export function mountVoice(app: Express): boolean {
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const token = process.env.ADMIN_API_TOKEN;
  if (!url || !key || !token) return false;

  const client = createClient(url, key, { auth: { persistSession: false } });
  registerVoiceAgentRoutes(app, { client, adminToken: token });
  return true;
}
