import 'dotenv/config';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import express from 'express';
import type { AddressInfo } from 'net';
import type { Server } from 'http';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { createSupabaseQrStore } from './supabaseStore';
import { registerQrRoutes } from './route';

const URL = process.env.VITE_SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

const haveCreds = Boolean(URL && KEY);
const describeLive = haveCreds ? describe : describe.skip;

describeLive('GET /q/:slug — live Express + live Supabase', () => {
  let admin: SupabaseClient;
  let server: Server;
  let baseUrl: string;
  const slug = `rte${Date.now().toString(36)}`;
  const targetPath = '/?src=rte-test&camp=integration';

  beforeAll(async () => {
    admin = createClient(URL!, KEY!, { auth: { persistSession: false } });
    const { error } = await admin.from('qr_codes').insert({
      slug,
      type: 'flyer',
      targetPath,
      label: 'route-integration',
    });
    if (error) throw error;

    const app = express();
    registerQrRoutes(app, createSupabaseQrStore(admin));

    await new Promise<void>(resolve => {
      server = app.listen(0, '127.0.0.1', resolve);
    });
    const addr = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  afterAll(async () => {
    await new Promise<void>(r => server?.close(() => r()));
    if (admin) await admin.from('qr_codes').delete().eq('slug', slug);
  });

  it('302-redirects to targetPath and increments scansTotal in DB', async () => {
    const res = await fetch(`${baseUrl}/q/${slug}`, { redirect: 'manual' });

    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe(targetPath);

    const { data } = await admin
      .from('qr_codes')
      .select('scansTotal')
      .eq('slug', slug)
      .single();
    expect(data!.scansTotal).toBe(1);
  });

  it('404s for unknown slug without touching DB', async () => {
    const res = await fetch(`${baseUrl}/q/nosuch99`, { redirect: 'manual' });
    expect(res.status).toBe(404);

    // existing test slug must still be at 1, not touched by this request
    const { data } = await admin
      .from('qr_codes')
      .select('scansTotal')
      .eq('slug', slug)
      .single();
    expect(data!.scansTotal).toBe(1);
  });

  it('404s for malformed slug (contains /, -, special chars) without DB call', async () => {
    const res = await fetch(`${baseUrl}/q/ab-cd`, { redirect: 'manual' });
    expect(res.status).toBe(404);
  });

  it('404s when slug is inactive (no redirect, no counter change)', async () => {
    await admin.from('qr_codes').update({ active: false }).eq('slug', slug);
    try {
      const res = await fetch(`${baseUrl}/q/${slug}`, { redirect: 'manual' });
      expect(res.status).toBe(404);

      const { data } = await admin
        .from('qr_codes')
        .select('scansTotal')
        .eq('slug', slug)
        .single();
      expect(data!.scansTotal).toBe(1); // unchanged
    } finally {
      await admin.from('qr_codes').update({ active: true }).eq('slug', slug);
    }
  });
});

if (!haveCreds) {
  // eslint-disable-next-line no-console
  console.warn('[qr route integration] SKIPPED: missing live credentials');
}
