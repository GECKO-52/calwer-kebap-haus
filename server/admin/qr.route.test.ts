import 'dotenv/config';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import express from 'express';
import type { AddressInfo } from 'net';
import type { Server } from 'http';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { registerAdminQrRoutes } from './qr.route';

const URL = process.env.VITE_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const haveCreds = Boolean(URL && SERVICE_KEY);
const describeLive = haveCreds ? describe : describe.skip;

describeLive('Admin QR routes — live DB', () => {
  let admin: SupabaseClient;
  let server: Server;
  let baseUrl: string;
  const TOKEN = 'adm-' + Date.now();
  const createdSlugs: string[] = [];

  const hdr = () => ({
    'Content-Type': 'application/json',
    'X-Admin-Token': TOKEN,
  });

  beforeAll(async () => {
    admin = createClient(URL!, SERVICE_KEY!, { auth: { persistSession: false } });
    const app = express();
    app.use(express.json());
    registerAdminQrRoutes(app, { client: admin, adminToken: TOKEN });

    await new Promise<void>(r => {
      server = app.listen(0, '127.0.0.1', r);
    });
    const addr = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  afterAll(async () => {
    await new Promise<void>(r => server?.close(() => r()));
    if (admin && createdSlugs.length) {
      await admin.from('qr_codes').delete().in('slug', createdSlugs);
    }
  });

  it('401 without admin token', async () => {
    const res = await fetch(`${baseUrl}/api/admin/qr`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'flyer' }),
    });
    expect(res.status).toBe(401);
  });

  it('201 creates a row with auto-generated slug; row persists in DB', async () => {
    const res = await fetch(`${baseUrl}/api/admin/qr`, {
      method: 'POST',
      headers: hdr(),
      body: JSON.stringify({
        type: 'flyer',
        label: 'Herbst-Flyer Nagold',
        targetPath: '/?src=flyer-nagold',
      }),
    });
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.slug).toMatch(/^[A-Za-z0-9]{8}$/);
    expect(body.type).toBe('flyer');
    expect(body.label).toBe('Herbst-Flyer Nagold');
    expect(body.targetPath).toBe('/?src=flyer-nagold');
    expect(body.active).toBe(true);
    expect(body.scansTotal).toBe(0);

    createdSlugs.push(body.slug);

    // Verify against DB
    const { data } = await admin
      .from('qr_codes')
      .select('slug,type,label')
      .eq('slug', body.slug)
      .single();
    expect(data).not.toBeNull();
    expect(data!.type).toBe('flyer');
  });

  it('400 on invalid type value', async () => {
    const res = await fetch(`${baseUrl}/api/admin/qr`, {
      method: 'POST',
      headers: hdr(),
      body: JSON.stringify({ type: 'bogus' }),
    });
    expect(res.status).toBe(400);
  });

  it('400 when targetPath exceeds 512 chars', async () => {
    const long = '/?src=' + 'x'.repeat(600);
    const res = await fetch(`${baseUrl}/api/admin/qr`, {
      method: 'POST',
      headers: hdr(),
      body: JSON.stringify({ type: 'flyer', targetPath: long }),
    });
    expect(res.status).toBe(400);
  });

  it('defaults targetPath to "/" when omitted', async () => {
    const res = await fetch(`${baseUrl}/api/admin/qr`, {
      method: 'POST',
      headers: hdr(),
      body: JSON.stringify({ type: 'karton' }),
    });
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.targetPath).toBe('/');
    createdSlugs.push(body.slug);
  });
});

if (!haveCreds) {
  // eslint-disable-next-line no-console
  console.warn('[admin qr route] SKIPPED: missing live credentials');
}
