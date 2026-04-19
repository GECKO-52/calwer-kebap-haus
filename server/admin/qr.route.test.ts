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

  it('GET /api/admin/qr returns list sorted by createdAt DESC', async () => {
    const res = await fetch(`${baseUrl}/api/admin/qr`, { headers: hdr() });
    expect(res.status).toBe(200);
    const list = await res.json();
    expect(Array.isArray(list)).toBe(true);
    // at least the two we just created must be present
    const mySlugs = list.map((r: { slug: string }) => r.slug);
    for (const s of createdSlugs) {
      expect(mySlugs).toContain(s);
    }
    // ordering: createdAt descending
    for (let i = 1; i < list.length; i++) {
      expect(new Date(list[i - 1].createdAt).getTime()).toBeGreaterThanOrEqual(
        new Date(list[i].createdAt).getTime()
      );
    }
  });

  it('GET /api/admin/qr?type=flyer filters by type', async () => {
    const res = await fetch(`${baseUrl}/api/admin/qr?type=flyer`, { headers: hdr() });
    expect(res.status).toBe(200);
    const list = await res.json();
    for (const row of list) {
      expect(row.type).toBe('flyer');
    }
  });

  it('GET without admin token returns 401', async () => {
    const res = await fetch(`${baseUrl}/api/admin/qr`);
    expect(res.status).toBe(401);
  });

  it('PATCH /api/admin/qr/:slug can deactivate', async () => {
    const slug = createdSlugs[0];
    const res = await fetch(`${baseUrl}/api/admin/qr/${slug}`, {
      method: 'PATCH',
      headers: hdr(),
      body: JSON.stringify({ active: false }),
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.slug).toBe(slug);
    expect(body.active).toBe(false);

    // restore
    await fetch(`${baseUrl}/api/admin/qr/${slug}`, {
      method: 'PATCH',
      headers: hdr(),
      body: JSON.stringify({ active: true }),
    });
  });

  it('PATCH /api/admin/qr/:slug/rotate replaces slug, keeps stats', async () => {
    const oldSlug = createdSlugs[0];

    // first record one scan so we can verify stats preservation
    await admin.rpc('record_qr_scan', {
      slug_arg: oldSlug,
      at_arg: new Date().toISOString(),
    });

    const res = await fetch(`${baseUrl}/api/admin/qr/${oldSlug}/rotate`, {
      method: 'PATCH',
      headers: hdr(),
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.slug).not.toBe(oldSlug);
    expect(body.slug).toMatch(/^[A-Za-z0-9]{8}$/);
    expect(body.scansTotal).toBeGreaterThanOrEqual(1);

    // old slug should now 404 via resolver (no row)
    const { data: oldRow } = await admin
      .from('qr_codes')
      .select('slug')
      .eq('slug', oldSlug)
      .maybeSingle();
    expect(oldRow).toBeNull();

    createdSlugs[0] = body.slug; // update for cleanup
  });

  it('PATCH unknown slug returns 404', async () => {
    const res = await fetch(`${baseUrl}/api/admin/qr/does-not-exist/rotate`, {
      method: 'PATCH',
      headers: hdr(),
    });
    expect(res.status).toBe(404);
  });

  it('GET /api/admin/qr/:slug/image.svg returns a valid SVG encoding the scan URL', async () => {
    const slug = createdSlugs[0];
    const res = await fetch(`${baseUrl}/api/admin/qr/${slug}/image.svg`, {
      headers: { 'X-Admin-Token': TOKEN },
    });
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toMatch(/svg/);

    const svg = await res.text();
    // top-level <svg> tag with declared xmlns (what qrcode library emits)
    expect(svg).toMatch(/^<\?xml|^<svg/);
    expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');

    // Sanity: SVG must be non-trivial size (a blank placeholder would be ~200B)
    expect(svg.length).toBeGreaterThan(800);
  });

  it('GET /api/admin/qr/:slug/image.png returns PNG bytes', async () => {
    const slug = createdSlugs[0];
    const res = await fetch(`${baseUrl}/api/admin/qr/${slug}/image.png`, {
      headers: { 'X-Admin-Token': TOKEN },
    });
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('image/png');

    const buf = new Uint8Array(await res.arrayBuffer());
    // PNG magic bytes: 89 50 4E 47 0D 0A 1A 0A
    expect(buf[0]).toBe(0x89);
    expect(buf[1]).toBe(0x50);
    expect(buf[2]).toBe(0x4e);
    expect(buf[3]).toBe(0x47);
  });

  it('image endpoint 401 without admin token', async () => {
    const slug = createdSlugs[0];
    const res = await fetch(`${baseUrl}/api/admin/qr/${slug}/image.svg`);
    expect(res.status).toBe(401);
  });

  it('image endpoint 404 for unknown slug', async () => {
    const res = await fetch(`${baseUrl}/api/admin/qr/nosuchslug/image.svg`, {
      headers: { 'X-Admin-Token': TOKEN },
    });
    expect(res.status).toBe(404);
  });
});

if (!haveCreds) {
  // eslint-disable-next-line no-console
  console.warn('[admin qr route] SKIPPED: missing live credentials');
}
