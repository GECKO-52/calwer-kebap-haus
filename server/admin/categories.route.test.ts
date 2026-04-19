import 'dotenv/config';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import express from 'express';
import type { AddressInfo } from 'net';
import type { Server } from 'http';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { registerAdminCategoryRoutes } from './categories.route';

const URL = process.env.VITE_SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const haveCreds = Boolean(URL && KEY);
const describeLive = haveCreds ? describe : describe.skip;

describeLive('Admin categories routes — live DB', () => {
  let admin: SupabaseClient;
  let server: Server;
  let baseUrl: string;
  const TOKEN = 'cat-' + Date.now();
  const slugPrefix = `itest${Date.now().toString(36)}`;
  const createdIds: number[] = [];

  beforeAll(async () => {
    admin = createClient(URL!, KEY!, { auth: { persistSession: false } });
    const app = express();
    app.use(express.json());
    registerAdminCategoryRoutes(app, { client: admin, adminToken: TOKEN });

    await new Promise<void>(r => {
      server = app.listen(0, '127.0.0.1', r);
    });
    const addr = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  afterAll(async () => {
    await new Promise<void>(r => server?.close(() => r()));
    if (admin) await admin.from('categories').delete().in('id', createdIds);
  });

  const hdr = () => ({ 'Content-Type': 'application/json', 'X-Admin-Token': TOKEN });

  it('401 without admin token', async () => {
    const res = await fetch(`${baseUrl}/api/admin/categories`);
    expect(res.status).toBe(401);
  });

  it('POST 201 creates + GET includes new row', async () => {
    const res = await fetch(`${baseUrl}/api/admin/categories`, {
      method: 'POST',
      headers: hdr(),
      body: JSON.stringify({ name: 'Integration-Test', slug: `${slugPrefix}-cat-a` }),
    });
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.name).toBe('Integration-Test');
    expect(body.isActive).toBe(true);
    createdIds.push(body.id);

    const list = await (await fetch(`${baseUrl}/api/admin/categories`, { headers: hdr() })).json();
    expect(list.find((c: { id: number }) => c.id === body.id)).toBeDefined();
  });

  it('POST 400 on invalid slug', async () => {
    const res = await fetch(`${baseUrl}/api/admin/categories`, {
      method: 'POST',
      headers: hdr(),
      body: JSON.stringify({ name: 'X', slug: 'Has Spaces And UPPERCASE' }),
    });
    expect(res.status).toBe(400);
  });

  it('POST 409 on duplicate slug', async () => {
    const res = await fetch(`${baseUrl}/api/admin/categories`, {
      method: 'POST',
      headers: hdr(),
      body: JSON.stringify({ name: 'Dup', slug: `${slugPrefix}-cat-a` }),
    });
    expect(res.status).toBe(409);
  });

  it('PATCH updates name + isActive', async () => {
    const id = createdIds[0];
    const res = await fetch(`${baseUrl}/api/admin/categories/${id}`, {
      method: 'PATCH',
      headers: hdr(),
      body: JSON.stringify({ name: 'Integration-Test v2', isActive: false }),
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.name).toBe('Integration-Test v2');
    expect(body.isActive).toBe(false);
  });

  it('DELETE 204 removes empty category', async () => {
    const id = createdIds[0];
    const res = await fetch(`${baseUrl}/api/admin/categories/${id}`, {
      method: 'DELETE',
      headers: hdr(),
    });
    expect(res.status).toBe(204);
    createdIds.shift();
  });

  it('DELETE 409 refuses if products reference the category', async () => {
    // create a category + product referencing it, expect delete to refuse
    const cat = await (
      await fetch(`${baseUrl}/api/admin/categories`, {
        method: 'POST',
        headers: hdr(),
        body: JSON.stringify({ name: 'WithProducts', slug: `${slugPrefix}-withprod` }),
      })
    ).json();
    createdIds.push(cat.id);

    const { data: prod, error: pErr } = await admin
      .from('products')
      .insert({
        categoryId: cat.id,
        name: 'test-prod',
        slug: `${slugPrefix}-prod`,
        basePrice: 999,
      })
      .select('id')
      .single();
    if (pErr) throw pErr;

    const res = await fetch(`${baseUrl}/api/admin/categories/${cat.id}`, {
      method: 'DELETE',
      headers: hdr(),
    });
    expect(res.status).toBe(409);

    // cleanup
    await admin.from('products').delete().eq('id', prod!.id);
  });
});

if (!haveCreds) {
  // eslint-disable-next-line no-console
  console.warn('[admin categories] SKIPPED: missing live credentials');
}
